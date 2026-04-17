import { PrismAsyncLight } from 'react-syntax-highlighter'
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript'
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript'
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx'
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql'
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css'
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup'
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown'
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml'
import go from 'react-syntax-highlighter/dist/esm/languages/prism/go'
import rust from 'react-syntax-highlighter/dist/esm/languages/prism/rust'
import java from 'react-syntax-highlighter/dist/esm/languages/prism/java'

PrismAsyncLight.registerLanguage('javascript', javascript)
PrismAsyncLight.registerLanguage('js', javascript)
PrismAsyncLight.registerLanguage('typescript', typescript)
PrismAsyncLight.registerLanguage('ts', typescript)
PrismAsyncLight.registerLanguage('jsx', jsx)
PrismAsyncLight.registerLanguage('tsx', tsx)
PrismAsyncLight.registerLanguage('python', python)
PrismAsyncLight.registerLanguage('py', python)
PrismAsyncLight.registerLanguage('bash', bash)
PrismAsyncLight.registerLanguage('sh', bash)
PrismAsyncLight.registerLanguage('shell', bash)
PrismAsyncLight.registerLanguage('json', json)
PrismAsyncLight.registerLanguage('sql', sql)
PrismAsyncLight.registerLanguage('css', css)
PrismAsyncLight.registerLanguage('html', markup)
PrismAsyncLight.registerLanguage('xml', markup)
PrismAsyncLight.registerLanguage('markdown', markdown)
PrismAsyncLight.registerLanguage('md', markdown)
PrismAsyncLight.registerLanguage('yaml', yaml)
PrismAsyncLight.registerLanguage('yml', yaml)
PrismAsyncLight.registerLanguage('go', go)
PrismAsyncLight.registerLanguage('rust', rust)
PrismAsyncLight.registerLanguage('rs', rust)
PrismAsyncLight.registerLanguage('java', java)

export { PrismAsyncLight as SyntaxHighlighter }
