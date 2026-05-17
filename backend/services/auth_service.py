import os
import re
import uuid
from typing import Any, Dict, List, Optional

import psycopg2
import psycopg2.extras
from passlib.context import CryptContext


class AuthService:
    def __init__(self) -> None:
        self.database_url = os.getenv(
            "DATABASE_URL",
            "postgresql://postgres:postgres@localhost:5432/amenbank"
        )
        self.pwd_context = CryptContext(
            schemes=["pbkdf2_sha256"],
            deprecated="auto",
        )
        self._init_db()

    def _get_connection(self):
        return psycopg2.connect(self.database_url)

    def _init_db(self) -> None:
        conn = self._get_connection()
        try:
            with conn.cursor() as cur:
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
        except Exception as e:
            print(f"Erreur d'initialisation DB : {e}")
        finally:
            conn.close()

    def _normalize_email(self, email: str) -> str:
        return email.strip().lower()

    def _validate_email(self, email: str) -> None:
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
            raise ValueError("Adresse email invalide.")

    def _validate_password(self, password: str) -> None:
        errors = []
        if len(password) < 8:
            errors.append("au moins 8 caractères")
        if not re.search(r"[A-Z]", password):
            errors.append("au moins une lettre majuscule")
        if not re.search(r"[a-z]", password):
            errors.append("au moins une lettre minuscule")
        if not re.search(r"\d", password):
            errors.append("au moins un chiffre")
        if not re.search(r"[!@#$%^&*()\-_=+\[\]{};:'\",.<>/?\\|`~]", password):
            errors.append("au moins un caractère spécial (!@#$%...)")
        if errors:
            raise ValueError(f"Mot de passe invalide : {', '.join(errors)}.")

    def _validate_phone(self, phone: str) -> str:
        cleaned = re.sub(r"[\s\-\.\(\)+]", "", phone)
        if cleaned.startswith("216"):
            cleaned = cleaned[3:]
        if not re.match(r"^[2-9]\d{7}$", cleaned):
            raise ValueError(
                "Numéro de téléphone invalide. Format attendu : 8 chiffres commençant par 2-9 (ex: 71234567)."
            )
        return cleaned

    def _user_row_to_dict(self, row: Dict[str, Any]) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "jobRole": row["job_role"],
            "address": row.get("address") or "",
            "phoneNumber": row.get("phone_number") or "",
        }

    def create_user(
        self,
        full_name: str,
        email: str,
        password: str,
        job_role: str,
        address: str = "",
        phone_number: str = "",
    ) -> Dict[str, Any]:
        """Crée un utilisateur sans créer de session (usage admin)."""
        normalized_email = self._normalize_email(email)
        self._validate_email(normalized_email)
        self._validate_password(password)

        cleaned_phone = ""
        if phone_number and phone_number.strip():
            cleaned_phone = self._validate_phone(phone_number)

        password_hash = self.pwd_context.hash(password)

        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    """
                    INSERT INTO portal_users (full_name, email, password_hash, job_role, address, phone_number)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING id, full_name, email, job_role, address, phone_number
                    """,
                    (
                        full_name.strip(),
                        normalized_email,
                        password_hash,
                        job_role.strip(),
                        address.strip(),
                        cleaned_phone,
                    ),
                )
                user = cur.fetchone()
            conn.commit()
            return self._user_row_to_dict(user)
        except Exception as e:
            conn.rollback()
            if "unique constraint" in str(e).lower():
                raise ValueError("Cette adresse email est déjà enregistrée.")
            raise e
        finally:
            conn.close()

    def signup(
        self,
        full_name: str,
        email: str,
        password: str,
        job_role: str,
        address: str = "",
        phone_number: str = "",
    ) -> Dict[str, Any]:
        """Crée un utilisateur ET une session (usage API publique)."""
        user = self.create_user(full_name, email, password, job_role, address, phone_number)

        conn = self._get_connection()
        try:
            token = uuid.uuid4().hex
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO portal_sessions (token, user_id) VALUES (%s, %s)",
                    (token, int(user["id"])),
                )
            conn.commit()
            return {"token": token, "user": user}
        finally:
            conn.close()

    def login(self, email: str, password: str) -> Dict[str, Any]:
        normalized_email = self._normalize_email(email)
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    "SELECT id, full_name, email, job_role, password_hash, address, phone_number FROM portal_users WHERE email = %s",
                    (normalized_email,),
                )
                user = cur.fetchone()

            if not user or not self.pwd_context.verify(password, user["password_hash"]):
                raise ValueError("Email ou mot de passe invalide.")

            token = uuid.uuid4().hex
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO portal_sessions (token, user_id) VALUES (%s, %s)",
                    (token, int(user["id"])),
                )
            conn.commit()
            return {"token": token, "user": self._user_row_to_dict(user)}
        finally:
            conn.close()

    def get_user_by_token(self, token: str) -> Optional[Dict[str, Any]]:
        if not token:
            return None
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT u.id, u.full_name, u.email, u.job_role, u.address, u.phone_number
                    FROM portal_sessions s
                    INNER JOIN portal_users u ON u.id = s.user_id
                    WHERE s.token = %s
                    """,
                    (token.strip(),),
                )
                user = cur.fetchone()
            return self._user_row_to_dict(user) if user else None
        finally:
            conn.close()

    def logout(self, token: str) -> None:
        if not token:
            return
        conn = self._get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM portal_sessions WHERE token = %s", (token.strip(),))
            conn.commit()
        finally:
            conn.close()

    def get_all_users(self) -> List[Dict[str, Any]]:
        conn = self._get_connection()
        try:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute(
                    "SELECT id, full_name, email, job_role, address, phone_number FROM portal_users ORDER BY id"
                )
                rows = cur.fetchall()
            return [self._user_row_to_dict(row) for row in rows]
        finally:
            conn.close()

    def delete_user(self, user_id: int) -> bool:
        conn = self._get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM portal_users WHERE id = %s RETURNING id", (user_id,))
                deleted = cur.fetchone()
            conn.commit()
            return deleted is not None
        finally:
            conn.close()

    def is_admin(self, token: str) -> bool:
        user = self.get_user_by_token(token)
        return user is not None and user.get("jobRole") == "Administrateur"
