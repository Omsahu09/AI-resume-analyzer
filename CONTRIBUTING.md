# Contributing to AI Resume Analyzer

Thank you for your interest in contributing! Here's how you can help:

## How to Contribute

### 1. Fork and Clone
```bash
git clone https://github.com/YOUR_USERNAME/ai-resume-analyzer.git
cd ai-resume-analyzer
```

### 2. Create a Feature Branch
```bash
git checkout -b feature/your-feature-name
```

### 3. Install Dependencies
```bash
npm run install:all
npm install -r ai-service/requirements.txt
```

### 4. Make Your Changes
- Follow the existing code style
- Test your changes locally using `npm run dev`
- Make clear, descriptive commit messages

### 5. Submit a Pull Request
- Push to your fork
- Open a PR with a clear description
- Link any related issues

## Development Setup

### Start All Services
```bash
npm run dev
```

### Start Individual Services
```bash
# Backend
npm run dev:server

# Frontend
npm run dev:client
```

### Testing
```bash
# Check backend syntax
npm --prefix server run check
```

## Project Structure

```
ai-resume-analyzer/
├── client/              # React frontend
├── server/              # Express backend
├── ai-service/          # Python NLP analyzer
├── README.md            # Main documentation
└── SETUP_GUIDE.md       # Detailed setup instructions
```

## Code Guidelines

- Use meaningful variable and function names
- Comment complex logic
- Follow ES6+ standards for JavaScript
- Use Python 3.10+ standards for Python
- Keep components small and reusable

## Reporting Issues

Please include:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Your environment (OS, Node version, Python version)

## Questions?

Open an issue or check existing discussions in the repository!

Thank you for contributing! 🚀
