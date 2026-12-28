import { build, defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// O HTML segue autônomo (inclusive file://). O módulo WebGL fica como texto
// até JOGAR. Seu gerador aleatório é local, inclusive nos UUIDs da biblioteca.
function cena(): Plugin {
  return {
    name: 'cena-3d',
    async transformIndexHtml(html) {
      const out = await build({
        configFile: false, logLevel: 'warn', publicDir: false,
        define: { 'Math.random': 'sorteio3D' },
        build: { write: false, target: 'es2019', minify: 'oxc', rolldownOptions: { input: 'src/r3d.ts', preserveEntrySignatures: 'strict', output: { format: 'es', minify: true } } },
      });
      const js = (Array.isArray(out) ? out[0] : out).output[0].code;
      const rng = 'let seed=7919;function sorteio3D(){return (seed=seed*16807%2147483647)/2147483647}';
      const code = (rng + js).replace(/<\/script/gi, '<\\/script');
      return html.replace('</body>', () => '<script id="cena" type="text/plain">' + code + '</script></body>');
    },
  };
}

export default defineConfig(({ mode }) => ({
  define: { __TESTE_FPS__: JSON.stringify(mode === 'teste-fps') },
  base: './',
  plugins: [cena(), viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000, target: 'es2019', cssCodeSplit: false },
  server: { host: true, port: 5173 },
}));
