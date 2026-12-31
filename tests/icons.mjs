import fs from 'node:fs'
import { languages } from '../src/config/programmingLanguages.ts'
for (const [, id] of languages) {
  if (id === 'assembly') continue
  const dir = 'node_modules/devicon/icons/' + id
  if (!fs.existsSync(dir)) {
    console.log(id)
    continue
  }
  const list = fs.readdirSync(dir)
  const file =
    list.find((f) => f.endsWith('-original.svg')) ||
    list.find((f) => f.endsWith('-plain.svg')) ||
    list[0]
  console.log(file)
  fs.copyFileSync(dir + '/' + file, 'public/logos/' + id + '.svg')
}
fs.copyFileSync('node_modules/devicon/LICENSE', 'public/logos/LICENSE.txt')
