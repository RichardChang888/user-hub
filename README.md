# userHub

Central identity, authentication and application-membership platform based on `userHub_BRD_Updated.pdf`.

## What is implemented

- Spring Boot REST API under `/api/v1`
- PostgreSQL schema managed by Flyway
- Immutable user UUID and origin application
- Credentials stored separately and hashed with BCrypt (cost 12)
- Application membership created with a new identity
- User create, read, search, update and soft-delete
- Administrator application registration, editing, permission management, credential rotation/revocation and safe deletion
- Application-aware authentication, failed-attempt tracking and temporary lockout
- OAuth2 client-credentials service authentication with five-minute scoped JWTs
- Trusted application/origin derivation from authenticated service tokens
- Unique, BCrypt-hashed service credentials provisioned from environment secrets
- RSA-signed end-user access tokens, rotating refresh tokens and persisted revocable sessions
- Persistent external signing keys and public JWKS discovery at `/.well-known/jwks.json`
- Standard safe errors and `X-Correlation-ID` propagation
- Persisted, paginated audit activity for administrator, user and application changes
- OpenAPI UI, Actuator health endpoint and Docker workflow
- Responsive React/TypeScript administrative user directory

This is an early V1 vertical slice. Secure existing-identity linking, password reset/change, metadata ownership, membership APIs, application roles and fine-grained administrator roles remain on the V1 roadmap.

## Local setup

Prerequisites: Docker with Compose and OpenSSL.

1. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

2. Populate `.env`. Generate unique values with a password manager or a command such as `openssl rand -base64 32`; do not copy generated output into source-controlled files.

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `POSTGRES_PASSWORD` | Yes | Password shared by PostgreSQL and the backend datasource. |
   | `USERHUB_ADMIN_USERNAME` | Yes | Initial userHub administrator sign-in name. |
   | `USERHUB_ADMIN_PASSWORD` | Yes | Initial administrator password; use a unique, high-entropy value. |
   | `INVOICEZEN_CLIENT_SECRET` | When invoiceZen integration is used | Bootstraps the local `invoicezen-service` credential. |
   | `BOOKINGZEN_CLIENT_SECRET` | When bookingZen integration is used | Bootstraps the local `bookingzen-service` credential. |
   | `POSTGRES_DB`, `POSTGRES_USER` | No | Database name and user; both default to `userhub`. |
   | `POSTGRES_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` | No | Override the default host ports `5435`, `8085`, and `3005`. |
   | `AUTH_COOKIE_SECURE` | No | Set to `true` when the UI is served over HTTPS. |

3. Generate the RSA signing key pair:

   ```bash
   mkdir -p .secrets
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out .secrets/private.pem
   openssl pkey -in .secrets/private.pem -pubout -out .secrets/public.pem
   chmod 600 .secrets/private.pem
   ```

   The private key must be PKCS#8 PEM and the public key must be X.509 SubjectPublicKeyInfo PEM. Docker Compose mounts these ignored files read-only at `/run/userhub-keys/private.pem` and `/run/userhub-keys/public.pem`.

4. Build and start the stack:

   ```bash
   docker compose up --build
   ```

PostgreSQL is exposed on host port `5435` by default to avoid common local conflicts. The `.env` file, `.secrets/`, PEM files, build output, IDE files, and logs are excluded from Git.

### Key and secret handling

- Never commit `.env`, private keys, client secrets, passwords, access tokens, refresh tokens, or database dumps.
- In production, inject secrets from the deployment platform's secret manager. Supply protected key paths through `USERHUB_JWT_PRIVATE_KEY_PATH` and `USERHUB_JWT_PUBLIC_KEY_PATH`; do not bake keys into a container image.
- Keep the same RSA key pair across ordinary server restarts. A restart does not invalidate tokens when the key is unchanged.
- Replacing the signing key invalidates JWTs signed by the previous key in the current single-key setup. Coordinate key rotation with session revocation and connected applications.
- The public key is intentionally exposed as JWKS at `/.well-known/jwks.json`; the private key must remain restricted to userHub.

- Admin UI: http://localhost:3005
- API: http://localhost:8085/api/v1/users
- OpenAPI: http://localhost:8085/swagger-ui.html
- Health: http://localhost:8085/actuator/health

The whole admin console uses one userHub administrator session, reused across Users and Applications. No working credentials are stored in this repository.

Deleting an application is a safe delete: it is removed from the active registry, its service credential and active refresh sessions are revoked, and linked identity history remains available for audit integrity. Already-issued access JWTs remain valid only until their short expiry.

The migration seeds `userHub`, `invoiceZen`, and `bookingZen` applications and their initial scopes. Obtain a short-lived service token:

```bash
curl -X POST http://localhost:8085/oauth2/token \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'grant_type=client_credentials' \
  --data-urlencode 'client_id=invoicezen-service' \
  --data-urlencode "client_secret=${INVOICEZEN_CLIENT_SECRET}"
```

Use the returned token to create a user. `applicationCode` is optional; if supplied, it must match the authenticated service:

```bash
curl -X POST http://localhost:8085/api/v1/registrations \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{"applicationCode":"invoiceZen","email":"user@example.com","username":"example.user","password":"A-secure-password-2026","firstName":"Example","lastName":"User"}'
```

Connected applications must notify userHub when they delete an identity by calling the global soft-delete endpoint with their service token and the immutable userHub UUID. The token requires the `users:delete` scope:

```bash
curl -X DELETE "http://localhost:8085/api/v1/users/${USERHUB_USER_ID}" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

userHub derives the deleting application and service actor from the signed token, revokes the user's active sessions, and persists a `USER_DELETED` audit event with identity details and before/after status. The seeded `invoiceZen` and `bookingZen` applications receive `users:delete`; newly registered systems must be granted that permission in Applications. A deletion performed only inside a downstream database cannot be detected automatically, so the downstream delete workflow must call this endpoint or reliably publish the equivalent integration event.

End-user authentication returns a 15-minute application-audience access token and a rotating 30-day refresh token. Refresh and logout remain service-authenticated:

```text
POST /api/v1/auth/authenticate
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
POST /api/v1/auth/change-password
POST /api/v1/auth/users/{userId}/sessions/revoke   # administrator
GET  /.well-known/jwks.json
```

Administrators create users with a temporary password in the userHub console. userHub stores only its BCrypt hash and returns `passwordChangeRequired: true` during authentication. The connected application must route that user to its change-password screen and call `POST /api/v1/auth/change-password` using its service token. After a successful change, userHub clears the requirement, revokes existing sessions, rejects the old password, and audits the action without recording either password.

## Development checks

```bash
cd backend && mvn test
cd frontend && npm install && npm run build
```
