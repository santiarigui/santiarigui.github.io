#!/usr/bin/env python3
"""Lightweight, dependency-free checks for the static portfolio."""

from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}


class SiteParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.references: list[tuple[str, str, int]] = []
        self.errors: list[str] = []
        self.main_count = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        element_id = values.get("id")
        if element_id:
            if element_id in self.ids:
                self.errors.append(f"id duplicado: #{element_id}")
            self.ids.add(element_id)
        if tag == "main":
            self.main_count += 1
        if tag == "img" and "alt" not in values:
            self.errors.append("imagen sin atributo alt")

        for attribute in ("src", "href", "poster"):
            value = values.get(attribute)
            if value:
                self.references.append((tag, value.strip(), self.getpos()[0]))
        for attribute in ("aria-labelledby", "aria-describedby", "for"):
            value = values.get(attribute)
            if value:
                for target in value.split():
                    self.references.append(("#id", target, self.getpos()[0]))


def check_text_file(path: Path, errors: list[str]) -> str:
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        errors.append(f"{path.relative_to(ROOT)} no es UTF-8 válido: {exc}")
        return ""
    if "\ufffd" in text:
        errors.append(f"{path.relative_to(ROOT)} contiene caracteres de reemplazo (posible corrupción de texto)")
    return text


def local_target(value: str) -> tuple[str, str] | None:
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc or value.startswith(("//", "data:")):
        return None
    path = unquote(parsed.path)
    if not path:
        return ("", unquote(parsed.fragment))
    if path.startswith("/"):
        path = path.lstrip("/")
    return path, unquote(parsed.fragment)


def check_css(path: Path, errors: list[str]) -> None:
    text = check_text_file(path, errors)
    # Check balanced CSS delimiters while ignoring comments and quoted strings.
    stack: list[tuple[str, int]] = []
    pairs = {"}": "{", ")": "(", "]": "["}
    quote: str | None = None
    escaped = False
    comment = False
    i = 0
    line = 1
    while i < len(text):
        ch = text[i]
        nxt = text[i + 1] if i + 1 < len(text) else ""
        if ch == "\n":
            line += 1
        if comment:
            if ch == "*" and nxt == "/":
                comment = False
                i += 2
                continue
        elif quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                quote = None
        elif ch == "/" and nxt == "*":
            comment = True
            i += 2
            continue
        elif ch in ("'", '"'):
            quote = ch
        elif ch in "{([":
            stack.append((ch, line))
        elif ch in "})]":
            if not stack or stack[-1][0] != pairs[ch]:
                errors.append(f"{path.relative_to(ROOT)}:{line}: delimitador CSS inesperado {ch}")
            else:
                stack.pop()
        i += 1
    if quote:
        errors.append(f"{path.relative_to(ROOT)}: cadena CSS sin cerrar")
    if comment:
        errors.append(f"{path.relative_to(ROOT)}: comentario CSS sin cerrar")
    for delimiter, line in stack:
        errors.append(f"{path.relative_to(ROOT)}:{line}: delimitador CSS sin cerrar {delimiter}")

    for url in re.findall(r"url\(\s*(['\"]?)(.*?)\1\s*\)", text, flags=re.IGNORECASE):
        target = local_target(url[1].strip())
        if target is None or not target[0]:
            continue
        candidate = (path.parent / target[0]).resolve()
        if not candidate.is_file():
            errors.append(f"{path.relative_to(ROOT)}: recurso CSS inexistente: {url[1]}")


def main() -> int:
    errors: list[str] = []
    html_path = ROOT / "index.html"
    html = check_text_file(html_path, errors)
    if not html.lstrip().lower().startswith("<!doctype html"):
        errors.append("index.html debe comenzar con <!doctype html>")

    parser = SiteParser()
    try:
        parser.feed(html)
        parser.close()
    except Exception as exc:  # HTMLParser reports malformed input conservatively.
        errors.append(f"index.html no se pudo analizar: {exc}")
    errors.extend(parser.errors)
    if parser.main_count != 1:
        errors.append(f"se esperaba un elemento <main>; encontrados: {parser.main_count}")

    for tag, value, line in parser.references:
        if tag == "#id":
            if value not in parser.ids:
                errors.append(f"index.html:{line}: referencia a id inexistente #{value}")
            continue
        target = local_target(value)
        if target is None:
            continue
        relative, fragment = target
        if not relative:
            if fragment and fragment not in parser.ids:
                errors.append(f"index.html:{line}: enlace a id inexistente #{fragment}")
            continue
        candidate = (ROOT / relative).resolve()
        if not candidate.is_relative_to(ROOT.resolve()) or not candidate.is_file():
            errors.append(f"index.html:{line}: recurso local inexistente: {value}")
        elif fragment and candidate == html_path.resolve() and fragment not in parser.ids:
            errors.append(f"index.html:{line}: enlace a id inexistente #{fragment}")

    css_path = ROOT / "assets/css/style.css"
    if css_path.exists():
        check_css(css_path, errors)
    else:
        errors.append("falta assets/css/style.css")

    if errors:
        print("Revisión del sitio: ERROR")
        for error in errors:
            print(f"- {error}")
        return 1
    print("Revisión del sitio: correcta (UTF-8, HTML, IDs, referencias locales y delimitadores CSS)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
