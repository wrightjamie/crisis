const fs = require('fs');
const path = require('path');

/**
 * Reads application version and release timestamp metadata from disk.
 * @param {string} [rootDir] - Project root directory containing package.json and src/version.json.
 * @returns {{ name: string, version: string, releasedAt: string|null }}
 */
function getVersionInfo(rootDir = path.join(__dirname, '..')) {
    const pkgPath = path.join(rootDir, 'package.json');
    const versionJsonPath = path.join(rootDir, 'src', 'version.json');

    let name = 'crisis';
    let version = '1.0.0';
    let releasedAt = null;

    try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg && typeof pkg.name === 'string' && pkg.name.trim()) {
            name = pkg.name.trim();
        }
        if (pkg && typeof pkg.version === 'string' && pkg.version.trim()) {
            version = pkg.version.trim();
        }
    } catch {
        // Fallback to defaults if package.json cannot be read
    }

    try {
        if (fs.existsSync(versionJsonPath)) {
            const meta = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
            if (meta && typeof meta.releasedAt === 'string' && !Number.isNaN(Date.parse(meta.releasedAt))) {
                releasedAt = meta.releasedAt;
            }
        }
    } catch {
        // Ignore malformed src/version.json and fall back to package.json mtime
    }

    if (!releasedAt) {
        try {
            releasedAt = fs.statSync(pkgPath).mtime.toISOString();
        } catch {
            releasedAt = null;
        }
    }

    return { name, version, releasedAt };
}

module.exports = { getVersionInfo };
