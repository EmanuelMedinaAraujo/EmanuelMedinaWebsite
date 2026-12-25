#!/usr/bin/env python3
"""Copy styles.css into every page, so the first paint needs one request instead of two.

    python3 tools/inline.py          # run after editing styles.css, script.js or a page
    python3 tools/inline.py --check  # exit 1 if a page is out of date

Each page gets only the rules it can use. A rule is dropped when it names a class or id that
appears neither in the page nor in script.js / arm.js. Standard library only; safe to run again.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SLOT = re.compile(r'<style id="css">.*?</style>', re.S)


def split_top(s, sep):
    """split at `sep`, but not inside brackets or quotes"""
    out, depth, quote, cur = [], 0, '', ''
    for ch in s:
        if quote:
            quote = '' if ch == quote else quote
        elif ch in '"\'':
            quote = ch
        elif ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == sep and not depth and not quote:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    return out + [cur]


def blocks(css):
    """yield (prelude, body) for each top-level rule; body is None for statements such as @import"""
    i = start = 0
    while i < len(css):
        ch = css[i]
        if ch in '"\'':
            i = css.index(ch, i + 1)
        elif ch == ';':
            yield css[start:i].strip(), None
            start = i + 1
        elif ch == '{':
            head, depth, j = css[start:i].strip(), 1, i
            while depth:
                j += 1
                if css[j] in '"\'':
                    j = css.index(css[j], j + 1)
                elif css[j] in '{}':
                    depth += 1 if css[j] == '{' else -1
            yield head, css[i + 1:j]
            i, start = j, j + 1
        i += 1


def needed(selector, names):
    outside = re.sub(r':(?:not|is|where|has)\((?:[^()]|\([^()]*\))*\)', '', selector)
    outside = re.sub(r'\[[^\]]*\]', '', outside)
    return all(n in names for n in re.findall(r'[.#](-?[A-Za-z_][\w-]*)', outside))


def prune(css, names):
    out = []
    for head, body in blocks(css):
        if body is None:
            out.append(head + ';')
        elif re.match(r'@(media|supports|container|layer)\b', head):
            inner = prune(body, names)
            if inner:
                out.append(f'{head}{{{inner}}}')
        elif head.startswith('@'):
            out.append(f'{head}{{{body.strip()}}}')
        else:
            keep = [s.strip() for s in split_top(head, ',') if needed(s, names)]
            if keep:
                out.append(f'{",".join(keep)}{{{body.strip().rstrip(";")}}}')
    return ''.join(out)


def main():
    css = re.sub(r'/\*.*?\*/', '', (ROOT / 'styles.css').read_text(), flags=re.S)
    css = re.sub(r'\s+', ' ', css)
    css = re.sub(r'\s*([{};])\s*', r'\1', css)
    js = ' '.join((ROOT / f).read_text() for f in ('script.js', 'arm.js'))
    js_names = set(re.findall(r'[A-Za-z_][\w-]*', js))
    stale = []
    for page in sorted(ROOT.glob('*.html')):
        old = page.read_text()
        assert SLOT.search(old), f'{page.name}: no <style id="css"> slot'
        body = SLOT.sub('', old)
        names = js_names | {'js'}
        for m in re.finditer(r'\b(?:class|id)="([^"]*)"', body):
            names |= set(m.group(1).split())
        small = prune(css, names)
        for name in re.findall(r'@keyframes ([\w-]+)', small):  # drop animations nothing plays any more
            if not re.search(rf'animation[^;}}]*\b{re.escape(name)}\b', small):
                small = re.sub(rf'@keyframes {re.escape(name)}\{{(?:[^{{}}]*\{{[^{{}}]*\}})*[^{{}}]*\}}', '', small)
        new = SLOT.sub(lambda _: f'<style id="css">{small}</style>', old)
        if new != old:
            stale.append(page.name)
            if '--check' not in sys.argv:
                page.write_text(new)
        print(f'{page.name:20} {len(css) / 1024:5.1f} -> {len(small) / 1024:5.1f} KB of CSS')
    print('out of date: ' + ', '.join(stale) if '--check' in sys.argv and stale else 'done')
    return 1 if '--check' in sys.argv and stale else 0


if __name__ == '__main__':
    sys.exit(main())
