import os
import psycopg2
import psycopg2.extras
from typing import List, Dict, Any, Optional

class StatsService:
    def __init__(self) -> None:
        self.database_url = os.getenv(
            "DATABASE_URL",
            "postgresql://postgres:postgres@localhost:5432/amenbank"
        )

    def _get_connection(self):
        return psycopg2.connect(self.database_url)

    def get_summary(self) -> Dict[str, Any]:
        conn = self._get_connection()
        res_data = {
            "nb_comptes": 0,
            "nb_transactions": 0,
            "nb_credits": 0,
            "nb_agences": 0,
            "montant_total": 0,
            "taux_adoption_digital": 0
        }
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                # 1. nb_comptes
                try:
                    cur.execute("SELECT COUNT(*) as count FROM dwh.dim_account")
                    res_data["nb_comptes"] = cur.fetchone()['count']
                except Exception as e: print(f"Error nb_comptes: {e}")

                # 2. nb_transactions
                try:
                    cur.execute("SELECT COUNT(*) as count FROM dwh.fact_transaction")
                    res_data["nb_transactions"] = cur.fetchone()['count']
                except Exception as e: print(f"Error nb_transactions: {e}")

                # 3. nb_credits
                try:
                    cur.execute("SELECT COUNT(*) as count FROM dwh.fact_credit_details")
                    res_data["nb_credits"] = cur.fetchone()['count']
                except Exception as e: print(f"Error nb_credits: {e}")

                # 4. nb_agences
                try:
                    cur.execute("SELECT COUNT(DISTINCT id) as count FROM dwh.dim_agency")
                    res_data["nb_agences"] = cur.fetchone()['count']
                except Exception as e: print(f"Error nb_agences: {e}")

                # 5. montant_total
                try:
                    cur.execute("SELECT SUM(amount) as sum FROM dwh.fact_transaction")
                    res_data["montant_total"] = float(cur.fetchone()['sum'] or 0)
                except Exception as e: print(f"Error montant_total: {e}")

                # 6. taux_adoption_digital
                try:
                    cur.execute("""
                        SELECT 
                            COUNT(*) as total,
                            COUNT(*) FILTER (WHERE dp.type = 'Digital') as digital
                        FROM dwh.fact_product_subscription fps
                        JOIN dwh.dim_product dp ON fps.product_id = dp.id
                    """)
                    res = cur.fetchone()
                    total_subs = res['total'] or 1
                    digital_subs = res['digital'] or 0
                    res_data["taux_adoption_digital"] = round((digital_subs / total_subs) * 100, 1)
                except Exception as e: print(f"Error digital: {e}")

                return res_data
        finally:
            conn.close()

    def get_evolution(self) -> List[Dict[str, Any]]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                # Joining on date instead of id if opening_date_id is missing
                cur.execute("""
                    SELECT dt.year, dt.month, COUNT(*) as nb_comptes
                    FROM dwh.dim_account da
                    JOIN dwh.dim_time dt ON da.creation_date::date = dt.date
                    WHERE dt.year BETWEEN 2022 AND 2025
                    GROUP BY dt.year, dt.month
                    ORDER BY dt.year, dt.month
                """)
                return cur.fetchall()
        except Exception as e:
            print(f"Error in get_evolution: {e}")
            raise e
        finally:
            conn.close()

    def search_agencies(self, search: str) -> List[Dict[str, Any]]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute("""
                    SELECT da.id, da.name, da.zone, da.address,
                           COUNT(DISTINCT dc.id) as nb_clients,
                           COUNT(DISTINCT dac.id) as nb_comptes,
                           COALESCE(AVG(fp.current_resources), 0) as ressources_moy
                    FROM dwh.dim_agency da
                    LEFT JOIN dwh.dim_customer dc ON dc.agency_id = da.id
                    LEFT JOIN dwh.dim_account dac ON dac.agency_id = da.id  
                    LEFT JOIN dwh.fact_performance fp ON fp.agency_id = da.id
                    WHERE LOWER(da.name) LIKE LOWER(%s)
                    GROUP BY da.id, da.name, da.zone, da.address
                    LIMIT 10
                """, (f"%{search}%",))
                results = cur.fetchall()
                # Convert Decimals to float for JSON serialization
                for r in results:
                    r['ressources_moy'] = float(r['ressources_moy'])
                return results
        finally:
            conn.close()

    def _read_csv(self, filename: str) -> List[Dict[str, Any]]:
        import csv
        filepath = os.path.join(os.path.dirname(__file__), "..", "forecasts_output", filename)
        if not os.path.exists(filepath):
            return []
        try:
            with open(filepath, mode='r', encoding='utf-8-sig') as f:
                return list(csv.DictReader(f))
        except Exception as e:
            print(f"Error reading {filename}: {e}")
            return []

    def get_all_agencies(self) -> List[Dict[str, Any]]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute("""
                    SELECT da.id, da.name, da.zone, da.address,
                           COUNT(DISTINCT dc.id) as nb_clients,
                           COUNT(DISTINCT dac.id) as nb_comptes,
                           COALESCE(AVG(fp.current_resources), 0) as ressources_moy,
                           COALESCE(AVG(fp.target_accounts), 0) as objectif_comptes
                    FROM dwh.dim_agency da
                    LEFT JOIN dwh.dim_customer dc ON dc.agency_id = da.id
                    LEFT JOIN dwh.dim_account dac ON dac.agency_id = da.id
                    LEFT JOIN dwh.fact_performance fp ON fp.agency_id = da.id
                    GROUP BY da.id, da.name, da.zone, da.address
                """)
                agencies = cur.fetchall()
                
                # Merge risk scores (keep most recent entry per agency)
                risk_data = self._read_csv("agency_risk_scores.csv")
                risk_map = {}
                for r in risk_data:
                    aid = str(r['agency_id'])
                    if aid not in risk_map or r.get('month_id', '') > risk_map[aid].get('month_id', ''):
                        risk_map[aid] = r

                for a in agencies:
                    a['ressources_moy'] = float(a['ressources_moy'])
                    a['objectif_comptes'] = float(a['objectif_comptes'])
                    r = risk_map.get(str(a['id']), {})
                    a['score_risque'] = int(r.get('score_risque', 0))
                    a['statut_risque'] = r.get('statut_risque', 'STABLE')
                
                return agencies
        finally:
            conn.close()

    def get_agency_details(self, agency_id: int) -> Dict[str, Any]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                # Basic info + Aggregates
                cur.execute("""
                    SELECT da.id, da.name, da.zone, da.address,
                           COUNT(DISTINCT dc.id) as nb_clients,
                           COUNT(DISTINCT dac.id) as nb_comptes,
                           COALESCE(AVG(fp.current_resources), 0) as ressources_moy,
                           COALESCE(AVG(fp.target_accounts), 0) as objectif_comptes,
                           COALESCE(AVG(fp.agency_visits), 0) as visites_moy,
                           COALESCE(AVG(fp.digital_connections), 0) as digital_moy
                    FROM dwh.dim_agency da
                    LEFT JOIN dwh.dim_customer dc ON dc.agency_id = da.id
                    LEFT JOIN dwh.dim_account dac ON dac.agency_id = da.id
                    LEFT JOIN dwh.fact_performance fp ON fp.agency_id = da.id
                    WHERE da.id = %s
                    GROUP BY da.id, da.name, da.zone, da.address
                """, (agency_id,))
                agency = cur.fetchone()
                if not agency:
                    return None
                
                # Convert Decimals
                for k in ['ressources_moy', 'objectif_comptes', 'visites_moy', 'digital_moy']:
                    agency[k] = float(agency[k])
                
                # History (last 12 months)
                cur.execute("""
                    SELECT dt.month_name, fp.current_resources
                    FROM dwh.fact_performance fp
                    JOIN dwh.dim_time dt ON fp.month_id = dt.id
                    WHERE fp.agency_id = %s
                    ORDER BY dt.year DESC, dt.month DESC
                    LIMIT 12
                """, (agency_id,))
                agency['history'] = cur.fetchall()[::-1]
                
                # Risk from CSV (most recent entry for this agency)
                risk_data = self._read_csv("agency_risk_scores.csv")
                agency_risks = [r for r in risk_data if str(r['agency_id']) == str(agency_id)]
                risk = max(agency_risks, key=lambda r: r.get('month_id', ''), default={}) if agency_risks else {}
                agency['risk'] = {
                    "score": int(risk.get('score_risque', 0)),
                    "status": risk.get('statut_risque', 'STABLE'),
                    "mom": int(float(risk.get('score_mom', 0))),
                    "atteinte": int(float(risk.get('score_atteinte', 0))),
                    "digital": int(float(risk.get('score_digital', 0)))
                }

                # Projections from top10 CSV (matched by agency name)
                top10 = self._read_csv("top10_agences.csv")
                proj = next((p for p in top10 if p.get('Agence', '').strip() == str(agency.get('name', '')).strip()), None)
                actuel = float(proj['Ressources actuelles (M TND)']) if proj else 0
                prj = float(proj['Projection 6 mois (M TND)']) if proj else 0
                evol = round((prj - actuel) / actuel * 100, 1) if actuel else 0
                agency['projection'] = {
                    "actuel": actuel,
                    "proj": prj,
                    "evol": evol
                }
                
                return agency
        finally:
            conn.close()

    def get_agencies_summary(self) -> Dict[str, Any]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute("""
                    SELECT
                        COUNT(DISTINCT da.id) AS nb_agences,
                        COUNT(DISTINCT da.zone) AS nb_zones,
                        COALESCE(AVG(fp.current_resources), 0) AS ressources_moy,
                        COALESCE(MAX(fp.current_resources), 0) AS ressources_max
                    FROM dwh.dim_agency da
                    LEFT JOIN dwh.fact_performance fp ON fp.agency_id = da.id
                """)
                row = cur.fetchone()
                return {
                    "nb_agences": int(row["nb_agences"]),
                    "nb_zones": int(row["nb_zones"]),
                    "ressources_moy": round(float(row["ressources_moy"]), 1),
                    "ressources_max": round(float(row["ressources_max"]), 1),
                }
        finally:
            conn.close()

    def get_clients_paged(self, page: int = 1, limit: int = 20, segment_filter: str = "") -> Dict[str, Any]:
        conn = self._get_connection()
        try:
            offset = (page - 1) * limit
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                # Get total count (with optional segment filter)
                if segment_filter:
                    cur.execute("""
                        SELECT COUNT(DISTINCT dc.id) AS total
                        FROM dwh.dim_customer dc
                        LEFT JOIN dwh.dim_segment ds ON ds.id = dc.segment_id
                        WHERE ds.name = %s
                    """, (segment_filter,))
                else:
                    cur.execute("SELECT COUNT(*) AS total FROM dwh.dim_customer")
                total = cur.fetchone()['total']

                # Get paged results
                if segment_filter:
                    cur.execute("""
                        SELECT dc.id, dc.full_name, dc.gender,
                               dc.income, dc.risk, dc.score,
                               ds.name AS segment,
                               da.name AS agency_name,
                               COUNT(dac.id) AS nb_comptes
                        FROM dwh.dim_customer dc
                        LEFT JOIN dwh.dim_segment ds ON ds.id = dc.segment_id
                        LEFT JOIN dwh.dim_agency da ON da.id = dc.agency_id
                        LEFT JOIN dwh.dim_account dac ON dac.customer_id = dc.id
                        WHERE ds.name = %s
                        GROUP BY dc.id, dc.full_name, dc.gender, dc.income, dc.risk, dc.score, ds.name, da.name
                        ORDER BY dc.id
                        LIMIT %s OFFSET %s
                    """, (segment_filter, limit, offset))
                else:
                    cur.execute("""
                        SELECT dc.id, dc.full_name, dc.gender,
                               dc.income, dc.risk, dc.score,
                               ds.name AS segment,
                               da.name AS agency_name,
                               COUNT(dac.id) AS nb_comptes
                        FROM dwh.dim_customer dc
                        LEFT JOIN dwh.dim_segment ds ON ds.id = dc.segment_id
                        LEFT JOIN dwh.dim_agency da ON da.id = dc.agency_id
                        LEFT JOIN dwh.dim_account dac ON dac.customer_id = dc.id
                        GROUP BY dc.id, dc.full_name, dc.gender, dc.income, dc.risk, dc.score, ds.name, da.name
                        ORDER BY dc.id
                        LIMIT %s OFFSET %s
                    """, (limit, offset))
                clients = cur.fetchall()

                return {
                    "clients": clients,
                    "total": total,
                    "page": page,
                    "pages": (total + limit - 1) // limit,
                }
        finally:
            conn.close()

    def get_clients_by_ids(self, ids: List[str], ml_segment: str = "") -> List[Dict[str, Any]]:
        """Fetch DWH client rows for a list of customer_ids (used for CSV-based segment filtering)."""
        if not ids:
            return []
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                placeholders = ",".join(["%s"] * len(ids))
                cur.execute(
                    f"""
                    SELECT dc.id, dc.full_name, dc.gender,
                           dc.income, dc.risk, dc.score,
                           ds.name AS segment,
                           da.name AS agency_name,
                           COUNT(dac.id) AS nb_comptes
                    FROM dwh.dim_customer dc
                    LEFT JOIN dwh.dim_segment ds ON ds.id = dc.segment_id
                    LEFT JOIN dwh.dim_agency da ON da.id = dc.agency_id
                    LEFT JOIN dwh.dim_account dac ON dac.customer_id = dc.id
                    WHERE dc.id IN ({placeholders})
                    GROUP BY dc.id, dc.full_name, dc.gender,
                             dc.income, dc.risk, dc.score, ds.name, da.name
                    ORDER BY dc.id
                    """,
                    ids,
                )
                clients = cur.fetchall()
                # Override segment with the ML segment name so badge colours are correct
                if ml_segment:
                    for c in clients:
                        c["segment"] = ml_segment
                return clients
        finally:
            conn.close()

    def get_client_details(self, client_id: str) -> Dict[str, Any]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                # 1. Profile
                cur.execute("""
                    SELECT dc.id, dc.full_name, dc.nationality, dc.gender,
                           dc.income, dc.risk, dc.score,
                           ds.name as segment,
                           da.name as agency_name, da.zone
                    FROM dwh.dim_customer dc
                    LEFT JOIN dwh.dim_segment ds ON ds.id = dc.segment_id
                    LEFT JOIN dwh.dim_agency da ON da.id = dc.agency_id
                    WHERE dc.id = %s
                """, (client_id,))
                client = cur.fetchone()
                if not client: return None
                
                # 2. Accounts
                cur.execute("""
                    SELECT dac.id, dac.type, dac.currency, dac.state, dac.balance
                    FROM dwh.dim_account dac
                    WHERE dac.customer_id = %s
                """, (client_id,))
                client['accounts'] = cur.fetchall()
                for a in client['accounts']:
                    a['balance'] = float(a['balance'])
                
                # 3. Subscriptions
                cur.execute("""
                    SELECT dp.name as produit, dp.type, fps.activation_date
                    FROM dwh.fact_product_subscription fps
                    JOIN dwh.dim_product dp ON dp.id = fps.product_id
                    WHERE fps.customer_id = %s
                    ORDER BY fps.activation_date DESC
                """, (client_id,))
                client['subscriptions'] = cur.fetchall()
                
                # 4. Transactions Summary
                cur.execute("""
                    SELECT COUNT(*) as nb_transactions,
                           COALESCE(SUM(amount), 0) as montant_total,
                           COALESCE(AVG(amount), 0) as montant_moyen,
                           COALESCE(MAX(amount), 0) as montant_max
                    FROM dwh.fact_transaction
                    WHERE source_customer_id = %s
                """, (client_id,))
                stats = cur.fetchone()
                client['transactions'] = {
                    "nb": stats['nb_transactions'],
                    "total": float(stats['montant_total']),
                    "moyen": float(stats['montant_moyen']),
                    "max": float(stats['montant_max'])
                }
                
                return client
        finally:
            conn.close()
