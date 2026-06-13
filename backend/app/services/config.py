from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    # Nama variabel harus sama dengan yang ada di file .env
    DATABASE_URL: str = "sqlite:///./sql_app.db"
    SECRET_KEY: str = "supersecretkey"
    RATE_LIMIT_DEFAULT: str = "100/day"
    
    # Konfigurasi agar membaca file .env
    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()