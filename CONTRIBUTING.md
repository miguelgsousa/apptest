# Contributing Guide

Thank you for considering contributing to TikTok Tracker! This document outlines the process and guidelines for contributing.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Style](#code-style)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Reporting Issues](#reporting-issues)

## 🤝 Code of Conduct

This project adheres to a code of conduct. By participating, you are expected to uphold this code:

- Be respectful and inclusive
- Welcome newcomers
- Focus on what is best for the community
- Show empathy towards other contributors

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- Git
- Code editor (VS Code recommended)

### Initial Setup

```bash
# Fork and clone the repository
git clone https://github.com/YOUR-USERNAME/tiktok-tracker.git
cd tiktok-tracker

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL-OWNER/tiktok-tracker.git

# Set up environment
cp .env.example .env
cp mobile/.env.example mobile/.env

# Install dependencies
cd server && npm install
cd ../mobile && npm install

# Start development environment
docker-compose up -d postgres
cd server && npm run dev
```

## 🔄 Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `bugfix/*` - Bug fixes
- `hotfix/*` - Urgent production fixes

### Creating a New Feature

```bash
# Update your local repository
git checkout develop
git pull upstream develop

# Create a feature branch
git checkout -b feature/your-feature-name

# Make your changes
# ... code, commit, test ...

# Push to your fork
git push origin feature/your-feature-name

# Create a Pull Request on GitHub
```

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

Examples:
```bash
feat(api): add endpoint for bulk account updates
fix(worker): resolve memory leak in polling worker
docs(readme): update deployment instructions
```

## 💅 Code Style

### Backend (Node.js)

- Use ES6+ features
- Async/await over callbacks
- Meaningful variable names
- Comment complex logic
- Maximum line length: 100 characters

```javascript
// Good
const fetchAccountData = async (username) => {
  try {
    const data = await tiktokService.fetch(username);
    return data;
  } catch (error) {
    logger.error('Failed to fetch account', { username, error });
    throw error;
  }
};

// Bad
function getAcc(u) {
  return tiktokService.fetch(u).then(d => d).catch(e => console.log(e));
}
```

### Frontend (React Native)

- Functional components with hooks
- Prop types or TypeScript
- Consistent naming (PascalCase for components)
- Extract reusable logic into hooks

```javascript
// Good
const AccountCard = ({ account, onPress }) => {
  const { colors } = useTheme();
  
  return (
    <TouchableOpacity onPress={onPress}>
      <Text style={{ color: colors.text }}>{account.username}</Text>
    </TouchableOpacity>
  );
};

// Bad
export default function card(props) {
  return <div onClick={props.onClick}>{props.acc.name}</div>
}
```

### Database

- Use prepared statements (prevent SQL injection)
- Index frequently queried columns
- Use transactions for multi-step operations
- Document complex queries

```javascript
// Good
const result = await pool.query(
  'SELECT * FROM tiktok_accounts WHERE id = $1',
  [accountId]
);

// Bad
const result = await pool.query(
  `SELECT * FROM tiktok_accounts WHERE id = ${accountId}`
);
```

## 🧪 Testing

### Running Tests

```bash
# Backend tests
cd server
npm test

# With coverage
npm run test:coverage

# Watch mode
npm test -- --watch
```

### Writing Tests

#### Unit Tests

```javascript
// server/src/routes/__tests__/tiktok-accounts.test.js
const request = require('supertest');
const app = require('../../index');

describe('GET /api/tiktok-accounts', () => {
  it('should return list of accounts', async () => {
    const response = await request(app)
      .get('/api/tiktok-accounts')
      .expect(200);
    
    expect(response.body).toHaveProperty('accounts');
    expect(Array.isArray(response.body.accounts)).toBe(true);
  });
});
```

#### Integration Tests

Test full workflows including database operations.

### Test Coverage

Aim for:
- Overall coverage: 80%+
- Critical paths: 100%
- New features: Must include tests

## 🔍 Code Review Checklist

Before submitting:

- [ ] Code follows style guidelines
- [ ] Tests pass locally
- [ ] New tests added for new features
- [ ] Documentation updated
- [ ] No console.log or debug code
- [ ] Environment variables documented
- [ ] Error handling implemented
- [ ] Security considerations addressed
- [ ] Performance impact considered

## 📝 Pull Request Process

### Before Submitting

1. **Update from upstream**
   ```bash
   git checkout develop
   git pull upstream develop
   git checkout your-feature-branch
   git rebase develop
   ```

2. **Run checks**
   ```bash
   npm run lint
   npm test
   docker-compose up -d --build
   ```

3. **Update documentation**
   - Update README if needed
   - Add JSDoc comments
   - Update CHANGELOG.md

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
Describe testing performed

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Tests pass
- [ ] Code follows style guidelines
- [ ] Documentation updated
- [ ] No breaking changes (or properly documented)
```

### Review Process

1. Automated checks must pass (CI/CD)
2. At least one approval required
3. No unresolved comments
4. Up-to-date with base branch
5. Squash commits if needed

## 🐛 Reporting Issues

### Bug Reports

Include:
- Clear title and description
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, Node version, Docker version)
- Screenshots/logs if applicable

### Feature Requests

Include:
- Clear description of the feature
- Use case / motivation
- Possible implementation approach
- Examples from other projects

## 🎯 Areas to Contribute

### Good First Issues

Look for issues labeled `good-first-issue`:
- Documentation improvements
- Small bug fixes
- Test coverage improvements

### Priority Areas

- Performance optimization
- Additional API endpoints
- Mobile UI enhancements
- Monitoring dashboards
- Integration tests
- Documentation

## 📚 Resources

### Documentation
- [README.md](./README.md) - Project overview
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Deployment guide
- [MONITORING.md](./MONITORING.md) - Monitoring setup
- [SECRETS_MANAGEMENT.md](./SECRETS_MANAGEMENT.md) - Security practices

### Technology Stack
- [Express.js Documentation](https://expressjs.com/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [React Native Documentation](https://reactnative.dev/)
- [Expo Documentation](https://docs.expo.dev/)
- [Docker Documentation](https://docs.docker.com/)

## 💬 Communication

- GitHub Issues - Bug reports and feature requests
- GitHub Discussions - Questions and ideas
- Pull Requests - Code contributions

## 🏆 Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Acknowledged in documentation

## ❓ Questions?

If you have questions:
1. Check existing documentation
2. Search closed issues
3. Open a new issue with the `question` label

Thank you for contributing! 🙏
