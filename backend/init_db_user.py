import os
import psycopg2
from dotenv import load_dotenv
from passlib.context import CryptContext

load_dotenv()

USERS = [
    {
        "full_name": "Admin Amen Bank",
        "email": "admin@amenbank.com.tn",
        "password": "AdminPassword123!",
        "job_role": "Administrateur",
        "address": "Siège Social, Av. Mohamed V, Tunis 1002",
        "phone_number": "71148000",
    },
    {
        "full_name": "Sarra Ben Ali",
        "email": "guichet@amenbank.com.tn",
        "password": "Guichet2024!",
        "job_role": "Agent de Guichet",
        "address": "Agence Tunis Centre, Av. Habib Bourguiba, Tunis",
        "phone_number": "71234567",
    },
    {
        "full_name": "Mohamed Karim",
        "email": "analyste@amenbank.com.tn",
        "password": "Finance2024!",
        "job_role": "Analyste Financier",
        "address": "Agence Sfax, Rue de la Liberté, Sfax 3000",
        "phone_number": "25678901",
    },
    {
        "full_name": "Leila Mansour",
        "email": "commissaire@amenbank.com.tn",
        "password": "Comptes2024!",
        "job_role": "Commissaire aux Comptes",
        "address": "Agence Sousse, Av. Mohammed V, Sousse 4000",
        "phone_number": "92345678",
    },
]


def init_users():
    pwd_context = CryptContext(
        schemes=["pbkdf2_sha256", "bcrypt_sha256", "bcrypt"],
        deprecated="auto",
    )

    database_url = os.getenv(
        "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/amenbank"
    )

    try:
        conn = psycopg2.connect(database_url)
        cur = conn.cursor()

        cur.execute("""
            CREATE TABLE IF NOT EXISTS portal_users (
                id SERIAL PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                job_role TEXT NOT NULL,
                address TEXT,
                phone_number TEXT
            )
        """)
        cur.execute("ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS address TEXT")
        cur.execute("ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS phone_number TEXT")
        cur.execute("""
            CREATE TABLE IF NOT EXISTS portal_sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        """)
        conn.commit()

        for user in USERS:
            cur.execute("SELECT id FROM portal_users WHERE email = %s", (user["email"],))
            if cur.fetchone():
                print(f"  → Déjà existant : {user['email']}")
                continue

            password_hash = pwd_context.hash(user["password"])
            cur.execute(
                """
                INSERT INTO portal_users (full_name, email, password_hash, job_role, address, phone_number)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    user["full_name"],
                    user["email"],
                    password_hash,
                    user["job_role"],
                    user["address"],
                    user["phone_number"],
                ),
            )
            conn.commit()
            print(f"  ✅ Créé : {user['email']}  ({user['job_role']})")

    except Exception as e:
        print(f"❌ Erreur : {e}")
    finally:
        if "conn" in locals():
            conn.close()


if __name__ == "__main__":
    print("=" * 55)
    print("  Initialisation des utilisateurs Amen Bank")
    print("=" * 55)
    init_users()
    print()
    print("Identifiants de test :")
    print(f"  {'Rôle':<25} {'Email':<35} {'Mot de passe'}")
    print(f"  {'-'*25} {'-'*35} {'-'*20}")
    for u in USERS:
        print(f"  {u['job_role']:<25} {u['email']:<35} {u['password']}")
    print("=" * 55)
