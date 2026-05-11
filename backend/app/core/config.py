from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "(RE)Sources Relationnelles API"
    secret_key: str = "change-me-in-production-use-openssl-rand-hex-32"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    database_url: str = "sqlite:///./relsources.db"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5180,http://127.0.0.1:5180"
    )

    class Config:
        env_file = ".env"


settings = Settings()
