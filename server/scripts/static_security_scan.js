import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

const serverSrc = path.join(projectRoot, 'server', 'src');
const clientSrc = path.join(projectRoot, 'client', 'src');

const findings = [];
let totalFilesScanned = 0;
let totalLinesScanned = 0;

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.git') {
        walkDir(fullPath, callback);
      }
    } else if (entry.isFile() && /\.(js|jsx|json|env|md)$/i.test(entry.name)) {
      callback(fullPath);
    }
  }
}

// Rules for Static Security Analysis
const rules = [
  {
    id: 'SEC-001',
    name: 'Hardcoded High-Entropy Secrets or API Keys',
    severity: 'CRITICAL',
    pattern: /(?:AIza[0-9A-Za-z-_]{35}|sk_live_[0-9a-zA-Z]{24}|ghp_[0-9a-zA-Z]{36}|-----BEGIN (?:RSA )?PRIVATE KEY-----)/g,
    excludePattern: /placeholder|mock|sample|example|test|not_configured/i
  },
  {
    id: 'SEC-002',
    name: 'Dangerous Dynamic Code Execution (eval / new Function)',
    severity: 'HIGH',
    pattern: /\b(?:eval\s*\(|new\s+Function\s*\()/g,
    excludePattern: null
  },
  {
    id: 'SEC-003',
    name: 'Unparameterized SQL String Interpolation',
    severity: 'HIGH',
    pattern: /(?:pool|connection|db)\.query\s*\(\s*`[^`]*\$\{/g,
    excludePattern: null
  },
  {
    id: 'SEC-004',
    name: 'Dangerous Shell Execution (child_process)',
    severity: 'HIGH',
    pattern: /\b(?:exec|execSync|spawn|spawnSync)\s*\(/g,
    excludePattern: null
  },
  {
    id: 'SEC-005',
    name: 'Raw DOM HTML Injection (dangerouslySetInnerHTML)',
    severity: 'MEDIUM',
    pattern: /dangerouslySetInnerHTML/g,
    excludePattern: null
  },
  {
    id: 'SEC-006',
    name: 'Insecure JWT Fallback in Production',
    severity: 'HIGH',
    pattern: /jwt\.sign\([^)]+,\s*['"][a-zA-Z0-9_-]{1,16}['"]\s*\)/g,
    excludePattern: null
  },
  {
    id: 'SEC-007',
    name: 'Sensitive Credential Exposure in Logs',
    severity: 'MEDIUM',
    pattern: /console\.(?:log|info|debug)\s*\([^)]*(?:password|token|secret|authorization)[^)]*\)/i,
    excludePattern: /masked|sanitized|status|verified|hash|length/i
  }
];

function scanFile(filePath) {
  totalFilesScanned++;
  const relPath = path.relative(projectRoot, filePath);
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  totalLinesScanned += lines.length;

  // Don't flag test fixtures for mock tokens or sample strings
  const isTest = relPath.includes('tests') || relPath.includes('test.');

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];

    for (const rule of rules) {
      if (isTest && (rule.id === 'SEC-001' || rule.id === 'SEC-006')) {
        continue; // Skip mock JWT/secret alerts inside test fixtures
      }

      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(line)) {
        if (rule.excludePattern && rule.excludePattern.test(line)) {
          continue;
        }

        findings.push({
          ruleId: rule.id,
          ruleName: rule.name,
          severity: rule.severity,
          file: relPath,
          line: lineIndex + 1,
          snippet: line.trim()
        });
      }
    }
  }
}

console.log('====================================================');
console.log('DropTrend AI — Static Security Analysis Scanner');
console.log('====================================================');
console.log(`Scanning targets:`);
console.log(`- Server source: ${serverSrc}`);
console.log(`- Client source: ${clientSrc}`);

walkDir(serverSrc, scanFile);
walkDir(clientSrc, scanFile);

console.log(`\nScan Complete:`);
console.log(`- Files Scanned: ${totalFilesScanned}`);
console.log(`- Lines Scanned: ${totalLinesScanned}`);
console.log(`- Total Security Findings: ${findings.length}`);
console.log('----------------------------------------------------');

if (findings.length === 0) {
  console.log('✓ STATUS: CLEAN (0 vulnerabilities or dangerous patterns identified)');
} else {
  console.log(`Findings Summary:`);
  for (const f of findings) {
    console.log(`[${f.severity}] ${f.ruleId}: ${f.ruleName}`);
    console.log(`  File: ${f.file}:${f.line}`);
    console.log(`  Snippet: ${f.snippet}\n`);
  }
}
console.log('====================================================');

process.exit(findings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH').length > 0 ? 1 : 0);
