import { MENU_FIRST, MENUS, PRODUCT_GROUP } from './config'
import { isHidden, isNew, type Posts } from './data'
import { href, listHref } from './route'

export type Entry = { name: string; href?: string; post?: number; head?: boolean; fresh?: boolean }
export type Group = Entry & { items: Entry[] }
export type Menu = { name: string; groups: Group[] }

export function buildMenus({ cats, posts }: Posts): Menu[] {
  const fresh = posts.filter(isNew)
  const freshIn = (g: string, c?: string) => fresh.some((p) => p.g === g && (c === undefined || p.c === c))

  const menus: Menu[] = MENUS.map(([name, groups]) => ({
    name,
    groups: groups.map(([g, items]) => ({
      name: g,
      items: items.map((x): Entry => {
        if (typeof x === 'string') return x.startsWith('#') ? { name: x.slice(1).trim(), head: true } : { name: x }
        const [label, to] = x
        return typeof to === 'number' ? { name: label, post: to, fresh: fresh.some((p) => p.id === to) } : { name: label, href: href(to) }
      }),
    })),
  }))

  const [dev, ...money] = menus
  for (const g of cats) {
    if (g.name !== PRODUCT_GROUP) {
      if (!isHidden(g.name)) dev.groups.push({ name: g.name, href: listHref(g.name), fresh: freshIn(g.name), items: g.subs.filter((c) => !isHidden(c)).map((c) => ({ name: c, href: listHref(g.name, c), fresh: freshIn(g.name, c) })) })
      continue
    }
    // 블로그의 금융상품 아래에 큰 분류나 항목과 같은 이름의 분류가 있으면 그곳에 연결한다 (분류 이름에는 /를 쓸 수 없다)
    for (const c of g.subs) {
      const found = money.flatMap((m) => m.groups).flatMap((x): Entry[] => [x, ...x.items]).find((x) => !x.href && !x.post && !x.head && x.name.replace('/', '') === c)
      const link = { href: listHref(g.name, c), fresh: freshIn(g.name, c) }
      if (found) { Object.assign(found, link); continue }
      const goods = money.find((m) => m.name === '상품') ?? money[0]
      let etc = goods.groups.find((x) => x.name === '관련 글')
      if (!etc) goods.groups.push(etc = { name: '관련 글', items: [] })
      etc.items.push({ name: c, ...link })
    }
  }
  // 연결된 글이나 화면이 없는 항목은 숨긴다. 큰 분류는 남긴다
  for (const g of money.flatMap((m) => m.groups)) {
    g.items = g.items.filter((x) => x.href || x.post || x.head).filter((x, i, all) => !x.head || (all[i + 1] && !all[i + 1].head))
  }
  const first = (g: Group) => MENU_FIRST.some((n) => g.name.startsWith(n))
  dev.groups = [...dev.groups.filter(first), ...dev.groups.filter((g) => !first(g))]
  return menus
}
export const groupFresh = (g: Group) => !!g.fresh || g.items.some((x) => x.fresh)
