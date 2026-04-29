const fs = require('fs');
const path = require('path');

const VIEWS_DIR = path.join(__dirname, 'src/views');

function getAllVueFiles(dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(getAllVueFiles(fullPath));
    else if (entry.name.endsWith('.vue')) results.push(fullPath);
  }
  return results;
}

function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const newLines = [];
  let modified = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Detect: } catch { or } catch (e) { or } catch (e: any) {
    if (/^\}\s*catch\s*(?:\([^)]*\))?\s*\{/.test(trimmed)) {
      // Found a catch block. Collect all lines until the matching closing brace.
      const indent = line.match(/^(\s*)/)[1];
      let depth = 1; // The { after catch opens at depth 1
      let catchBodyLines = [];
      let j = i + 1;

      while (j < lines.length && depth > 0) {
        const cline = lines[j];
        // Count braces, but skip braces inside strings
        const stripped = cline.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '');
        for (const ch of stripped) {
          if (ch === '{') depth++;
          if (ch === '}') depth--;
        }
        if (depth > 0) {
          catchBodyLines.push(cline);
        }
        j++;
      }
      // j now points to the line AFTER the closing brace of catch
      // The closing brace line is lines[j-1]
      const closingLine = lines[j - 1];

      // Check if catch body contains mock data
      const bodyText = catchBodyLines.join('\n');
      const hasMock =
        /\.value\s*=\s*\[[\s\S]*\{[\s\S]*id:/.test(bodyText) ||
        /MOCK_/.test(bodyText) ||
        /mockData|mockCycles|mockTickets/.test(bodyText) ||
        (/\.value\s*=\s*\[/.test(bodyText) && /empNo|flowerName|deptName|positionCode|title:|name:|label:/.test(bodyText));

      if (hasMock) {
        modified = true;

        // Check if catch has error parameter
        let catchLine;
        if (/catch\s*\{/.test(trimmed)) {
          catchLine = line.replace(/catch\s*\{/, 'catch (e: any) {');
        } else if (/catch\s*\(\s*\)/.test(trimmed)) {
          catchLine = line.replace(/catch\s*\(\s*\)/, 'catch (e: any)');
        } else if (/catch\s*\(\s*e\s*\)/.test(trimmed)) {
          catchLine = line.replace(/catch\s*\(\s*e\s*\)/, 'catch (e: any)');
        } else {
          catchLine = line;
        }

        newLines.push(catchLine);

        // Determine error handling: use toast if available, else console.error
        const hasToast = /import.*toast/.test(content) || /toast\.(error|warning|success)/.test(content);
        const innerIndent = indent + '    ';

        if (hasToast) {
          newLines.push(`${innerIndent}toast.error(\`加载失败: \${e?.message || e}\`)`);
        } else {
          newLines.push(`${innerIndent}console.error('加载失败:', e)`);
        }

        // Add the closing brace
        newLines.push(closingLine);
        i = j;
      } else {
        // No mock data, keep original
        newLines.push(line);
        i++;
      }
    } else {
      newLines.push(line);
      i++;
    }
  }

  let result = newLines.join('\n');

  // If modified and uses toast but doesn't import it, add import
  if (modified && /toast\.error/.test(result) && !/import.*toast/.test(result)) {
    const resultLines = result.split('\n');
    let lastImportIdx = -1;
    for (let k = 0; k < resultLines.length; k++) {
      if (/^import\s/.test(resultLines[k].trim())) lastImportIdx = k;
    }
    if (lastImportIdx >= 0) {
      resultLines.splice(lastImportIdx + 1, 0, "import { toast } from '@/utils/toast'");
      result = resultLines.join('\n');
    }
  }

  return { content: result, modified };
}

const files = getAllVueFiles(VIEWS_DIR);
let modifiedCount = 0;
const modifiedFiles = [];

for (const filePath of files) {
  try {
    const { content, modified } = processFile(filePath);
    if (modified) {
      fs.writeFileSync(filePath, content, 'utf-8');
      modifiedCount++;
      modifiedFiles.push(path.relative(__dirname, filePath));
    }
  } catch (err) {
    console.error(`Error processing ${path.relative(__dirname, filePath)}: ${err.message}`);
  }
}

console.log(`\nProcessed ${files.length} Vue files`);
console.log(`Modified ${modifiedCount} files:`);
modifiedFiles.forEach(f => console.log(`  ✓ ${f}`));
