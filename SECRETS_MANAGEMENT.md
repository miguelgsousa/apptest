# Secrets Management Guide

This document outlines best practices for managing sensitive configuration and secrets in the TikTok Tracker application.

## 🔐 Overview

Secrets include:
- Database credentials
- API keys (TikTok API)
- JWT signing secrets
- Third-party service credentials
- SSL/TLS certificates

## Development Environment

### Using .env Files

For local development, use `.env` files (never commit to version control):

```bash
# Copy example file
cp .env.example .env

# Edit with your values
nano .env
```

**Important**: Ensure `.env` is in `.gitignore`:
```
.env
.env.local
.env.*.local
```

### Directory Structure
```
project/
├── .env                    # Root environment (docker-compose)
├── .env.example            # Template (safe to commit)
├── server/
│   ├── .env               # Server-specific (optional)
│   └── .env.example
└── mobile/
    └── .env               # Mobile-specific (optional)
```

## Production Environments

**Never use .env files in production!** Use one of these methods:

### 1. Docker Secrets (Docker Swarm)

#### Setup
```bash
# Initialize swarm
docker swarm init

# Create secrets
echo "production_db_password" | docker secret create db_password -
echo "production_jwt_secret" | docker secret create jwt_secret -
echo "tiktok_api_key_value" | docker secret create tiktok_api_key -
```

#### Update docker-compose.yml
```yaml
version: '3.8'

services:
  server:
    # ... other config
    secrets:
      - db_password
      - jwt_secret
      - tiktok_api_key
    environment:
      DB_PASSWORD_FILE: /run/secrets/db_password
      JWT_SECRET_FILE: /run/secrets/jwt_secret
      TIKTOK_API_KEY_FILE: /run/secrets/tiktok_api_key

secrets:
  db_password:
    external: true
  jwt_secret:
    external: true
  tiktok_api_key:
    external: true
```

#### Read secrets in application
```javascript
// server/src/utils/secrets.js
const fs = require('fs');
const path = require('path');

function getSecret(name) {
  const envVar = process.env[name];
  const fileVar = process.env[`${name}_FILE`];
  
  if (fileVar) {
    try {
      return fs.readFileSync(fileVar, 'utf8').trim();
    } catch (error) {
      console.error(`Failed to read secret ${name} from file:`, error);
    }
  }
  
  return envVar;
}

module.exports = {
  dbPassword: getSecret('DB_PASSWORD'),
  jwtSecret: getSecret('JWT_SECRET'),
  tiktokApiKey: getSecret('TIKTOK_API_KEY'),
};
```

### 2. Kubernetes Secrets

#### Create secrets
```bash
kubectl create secret generic tiktok-tracker-secrets \
  --from-literal=db-password='production_db_password' \
  --from-literal=jwt-secret='production_jwt_secret' \
  --from-literal=tiktok-api-key='your_api_key'
```

#### Use in deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: tiktok-tracker-server
spec:
  template:
    spec:
      containers:
      - name: server
        image: tiktok-tracker-server:latest
        env:
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: db-password
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: jwt-secret
        - name: TIKTOK_API_KEY
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: tiktok-api-key
```

### 3. AWS Secrets Manager

#### Install AWS SDK
```bash
npm install @aws-sdk/client-secrets-manager
```

#### Implementation
```javascript
// server/src/utils/aws-secrets.js
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'us-east-1' });

async function getSecret(secretName) {
  try {
    const response = await client.send(
      new GetSecretValueCommand({ SecretId: secretName })
    );
    
    if (response.SecretString) {
      return JSON.parse(response.SecretString);
    }
  } catch (error) {
    console.error(`Failed to retrieve secret ${secretName}:`, error);
    throw error;
  }
}

module.exports = { getSecret };
```

#### Usage
```javascript
// server/src/index.js
const { getSecret } = require('./utils/aws-secrets');

async function startServer() {
  // Load secrets on startup
  const secrets = await getSecret('tiktok-tracker/production');
  
  process.env.DB_PASSWORD = secrets.dbPassword;
  process.env.JWT_SECRET = secrets.jwtSecret;
  process.env.TIKTOK_API_KEY = secrets.tiktokApiKey;
  
  // Continue with server initialization
  // ...
}
```

### 4. Azure Key Vault

#### Install Azure SDK
```bash
npm install @azure/keyvault-secrets @azure/identity
```

#### Implementation
```javascript
// server/src/utils/azure-secrets.js
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');

const vaultUrl = process.env.AZURE_VAULT_URL;
const credential = new DefaultAzureCredential();
const client = new SecretClient(vaultUrl, credential);

async function getSecret(secretName) {
  try {
    const secret = await client.getSecret(secretName);
    return secret.value;
  } catch (error) {
    console.error(`Failed to retrieve secret ${secretName}:`, error);
    throw error;
  }
}

module.exports = { getSecret };
```

### 5. HashiCorp Vault

#### Install Vault client
```bash
npm install node-vault
```

#### Implementation
```javascript
// server/src/utils/vault-secrets.js
const vault = require('node-vault');

const client = vault({
  endpoint: process.env.VAULT_ADDR || 'http://127.0.0.1:8200',
  token: process.env.VAULT_TOKEN,
});

async function getSecrets(path) {
  try {
    const result = await client.read(path);
    return result.data.data;
  } catch (error) {
    console.error(`Failed to read secrets from ${path}:`, error);
    throw error;
  }
}

module.exports = { getSecrets };
```

## Secret Rotation

### Best Practices

1. **Regular Rotation**: Rotate secrets every 90 days
2. **Immediate Rotation**: After suspected compromise
3. **Zero-Downtime**: Use blue-green deployment for rotation

### Rotation Process

#### Database Password
```bash
# 1. Create new password
NEW_PASSWORD=$(openssl rand -base64 32)

# 2. Update database user
docker-compose exec postgres psql -U postgres -c \
  "ALTER USER tiktok_user WITH PASSWORD '$NEW_PASSWORD';"

# 3. Update secret
echo "$NEW_PASSWORD" | docker secret create db_password_v2 -

# 4. Update service to use new secret
docker service update --secret-rm db_password --secret-add db_password_v2 server

# 5. Remove old secret
docker secret rm db_password
```

#### JWT Secret
```bash
# 1. Generate new secret
NEW_SECRET=$(openssl rand -base64 32)

# 2. Support both old and new (grace period)
# Update application to validate both secrets

# 3. Update secret
echo "$NEW_SECRET" | docker secret create jwt_secret_v2 -

# 4. After grace period, remove old secret
```

## Environment-Specific Configuration

### Structure
```
config/
├── default.json        # Default values (non-sensitive)
├── development.json    # Dev overrides
├── production.json     # Prod overrides (references secrets)
└── test.json          # Test overrides
```

### Using node-config
```bash
npm install config
```

```javascript
// config/default.json
{
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  },
  "database": {
    "host": "localhost",
    "port": 5432,
    "name": "tiktok_tracker"
  }
}

// config/production.json
{
  "database": {
    "host": "production-db.example.com",
    "password": "${DB_PASSWORD}"  // Loaded from environment
  }
}
```

## Security Checklist

- [ ] Never commit secrets to version control
- [ ] Use different secrets for each environment
- [ ] Rotate secrets regularly
- [ ] Limit secret access (principle of least privilege)
- [ ] Audit secret access
- [ ] Encrypt secrets at rest
- [ ] Use TLS for secrets in transit
- [ ] Implement secret expiration
- [ ] Monitor for secret leaks (GitHub secret scanning, etc.)
- [ ] Document secret ownership and rotation procedures

## Auditing & Compliance

### Log Secret Access
```javascript
// server/src/utils/secrets.js
const logger = require('./logger');

function getSecret(name) {
  logger.audit('Secret accessed', {
    secret: name,
    timestamp: new Date().toISOString(),
    service: process.env.SERVICE_NAME,
  });
  
  // ... retrieve secret
}
```

### Secret Access Patterns
- Use service accounts, not personal credentials
- Implement role-based access control (RBAC)
- Require MFA for secret management operations
- Maintain audit logs for compliance (SOC2, HIPAA, etc.)

## Emergency Procedures

### Secret Compromise Response

1. **Immediately rotate compromised secret**
2. **Invalidate all active sessions (if JWT)**
3. **Audit logs for unauthorized access**
4. **Notify security team and stakeholders**
5. **Document incident in postmortem**

### Example: Compromised JWT Secret
```bash
# 1. Generate new secret
NEW_JWT_SECRET=$(openssl rand -base64 32)

# 2. Update secret in production
kubectl create secret generic jwt-secret-new --from-literal=secret=$NEW_JWT_SECRET

# 3. Rolling update of services
kubectl set env deployment/server JWT_SECRET=$NEW_JWT_SECRET

# 4. Monitor for errors
kubectl logs -f deployment/server

# 5. All existing JWTs are now invalid (users must re-login)
```

## Tools & Resources

### Secret Generation
```bash
# Strong random password (32 characters)
openssl rand -base64 32

# UUID
uuidgen

# Hex string
openssl rand -hex 32
```

### Secret Scanning
- [git-secrets](https://github.com/awslabs/git-secrets)
- [truffleHog](https://github.com/trufflesecurity/truffleHog)
- [detect-secrets](https://github.com/Yelp/detect-secrets)
- GitHub Secret Scanning (built-in)

### Pre-commit Hook
```bash
# .git/hooks/pre-commit
#!/bin/bash
git diff --cached --name-only | xargs grep -i "password\|secret\|api_key" && exit 1
exit 0
```

## References

- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [Docker Secrets Documentation](https://docs.docker.com/engine/swarm/secrets/)
- [Kubernetes Secrets Documentation](https://kubernetes.io/docs/concepts/configuration/secret/)
- [The Twelve-Factor App: Config](https://12factor.net/config)
