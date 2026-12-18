import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import postcss from 'postcss';

const root = process.cwd();
const sourceRoot = path.join(root, 'src/renderer/styles');
const outputRoot = path.join(root, 'dist/renderer');
const expectedLayers = [
  './01-library-remap.css',
  './02-tokens-themes.css',
  './03-reset.css',
  './04-autofill.css',
  './05-components.css',
];
const namedColors = new Set((
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor'.split(/\s+/)
));

const collectCss = async (directory) => {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  const nested = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectCss(entryPath);
    return entry.isFile() && entry.name.endsWith('.css') ? [entryPath] : [];
  }));
  return nested.flat();
};

const sourceFiles = await collectCss(sourceRoot);
const outputFiles = await collectCss(outputRoot);
const allFiles = [...sourceFiles, ...outputFiles];
const mode = process.argv[2] ?? 'all';
const allowedModes = new Set(['units', 'colors', 'physical', 'cascade', 'css']);
if (!allowedModes.has(mode)) throw new Error(`نوع التدقيق مش معروف: ${mode}`);

const failures = [];
const report = (file, line, message) => failures.push(`${path.relative(root, file)}:${line}: ${message}`);

if (mode === 'cascade' || mode === 'css') {
  const entryPath = path.join(sourceRoot, 'index.css');
  const entryText = await readFile(entryPath, 'utf8');
  const imports = [...entryText.matchAll(/@import\s+['"]([^'"]+)['"]\s*;/g)].map((match) => match[1]);
  if (imports.length !== expectedLayers.length || imports.some((value, index) => value !== expectedLayers[index])) {
    failures.push('src/renderer/styles/index.css:1: ترتيب طبقات DS-08 لازم يطابق قائمة الطبقات الخمس حرفيًا.');
  }
}

if (mode === 'css' && outputFiles.length === 0) {
  failures.push('dist/renderer: مفيش CSS مُجمّع؛ شغّل بناء Vite قبل تدقيق المخرج.');
}

if (mode !== 'cascade') {
  for (const file of allFiles) {
    const css = await readFile(file, 'utf8');
    let ast;
    try {
      ast = postcss.parse(css, { from: file });
    } catch (error) {
      failures.push(`${path.relative(root, file)}: تعذر تحليل CSS: ${error.message}`);
      continue;
    }

    ast.walkDecls((declaration) => {
      const property = declaration.prop.toLowerCase();
      const value = declaration.value;
      if ((mode === 'units' || mode === 'css') && /(?:^|[\s(,:])[-+]?(?:\d*\.)?\d+px\b/i.test(value)) {
        report(file, declaration.source?.start?.line ?? 1, 'وحدة px ممنوعة.');
      }
      if ((mode === 'colors' || mode === 'css') && /#[\da-f]{3,8}\b|\brgba?\s*\(/i.test(value)) {
        report(file, declaration.source?.start?.line ?? 1, 'استخدم hsl() أو hsla() فقط للألوان.');
      }
      if (mode === 'colors' || mode === 'css') {
        const words = value.toLowerCase().match(/[a-z]+/g) ?? [];
        if (words.some((word) => namedColors.has(word))) {
          report(file, declaration.source?.start?.line ?? 1, 'أسماء الألوان وقيم transparent/currentColor ممنوعة؛ استخدم توكن لون بصيغة HSL.');
        }
      }
      if ((mode === 'physical' || mode === 'css') && /^(left|right|width|height|min-width|max-width|min-height|max-height)$/i.test(property)) {
        report(file, declaration.source?.start?.line ?? 1, `الخاصية الفيزيائية ${property} ممنوعة؛ استخدم الخاصية المنطقية المقابلة.`);
      }
    });
    ast.walkComments((comment) => {
      const value = comment.text;
      if ((mode === 'units' || mode === 'css') && /\b[-+]?(?:\d*\.)?\d+px\b/i.test(value)) {
        report(file, comment.source?.start?.line ?? 1, 'وحدة px ممنوعة حتى داخل التعليقات.');
      }
      if ((mode === 'colors' || mode === 'css') && /#[\da-f]{3,8}\b|\brgba?\s*\(/i.test(value)) {
        report(file, comment.source?.start?.line ?? 1, 'صيغة HEX وRGB ممنوعة حتى داخل التعليقات.');
      }
    });
  }
}

if (failures.length > 0) {
  console.error(`فشل تدقيق CSS (${failures.length} مخالفة):\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`تدقيق CSS (${mode}) ناجح على ${allFiles.length} ملف.`);
}
