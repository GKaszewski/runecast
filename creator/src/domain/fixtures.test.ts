import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runecastData, vanillaIds } from './data'
import { importFiles } from './import'
import { validate } from './validate'

// Same files as the Java FixtureContractTest: the creator must reject exactly the recipes Runecast skips.
const fixtures = join(import.meta.dir, '../../fixtures')

for (const dir of readdirSync(fixtures)) {
  test(`fixture ${dir}`, () => {
    const files = readdirSync(join(fixtures, dir)).filter(f => f !== 'expected.json')
      .map(f => ({ name: f, data: readFileSync(join(fixtures, dir, f), 'utf8') }))
    const expected = JSON.parse(readFileSync(join(fixtures, dir, 'expected.json'), 'utf8')).kept
    const { project } = importFiles(files, runecastData)
    const errorPaths = validate(project, runecastData, vanillaIds).filter(i => i.severity === 'error').map(i => i.path)
    const kept = [
      ...project.addons.map((a, i) => ({ e: a.enchantment, recipes: a.recipes, prefix: `addons.${i}.recipes.` })),
      ...project.newEnchantments.map((n, i) => ({ e: n.enchantment, recipes: n.recipes, prefix: `newEnchantments.${i}.recipes.` })),
    ].flatMap(({ e, recipes, prefix }) => recipes
      .filter((_, j) => !errorPaths.some(p => p.startsWith(`${prefix}${j}.`) || p === `${prefix}${j}`))
      .map(r => ({ enchantment: e, from_level: r.fromLevel, to_level: r.toLevel, targets: r.targets })))
    expect(kept).toEqual(expected)
  })
}
