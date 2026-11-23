# Deploy on VPS

1. Create the env file (never commit it):
   cp server/.env.example server/.env
   Then set SECURE_KEY to a long random value: openssl rand -hex 32

2. Start:
   docker compose up -d --build

3. URLs:
   Frontend: http://201.18.222.123:8082
   Backend:  https://bholajeefabrics-backend.duckdns.org/api/health

4. Change VITE_API_ORIGIN in docker-compose.yml when you get a domain,
   then rebuild the frontend: docker compose up -d --build frontend
