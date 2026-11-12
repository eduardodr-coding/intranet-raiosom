<?php
/**
 * Texto formatado das publicações do mural (negrito, cor, fonte, listas...). O navegador já manda
 * um HTML limpo, mas NUNCA se confia nele: aqui o HTML é reconstruído do zero, só com as tags e os
 * estilos permitidos (as mesmas listas de packages/shared/src/texto-rico.ts). Qualquer outra coisa
 * (scripts, atributos, links, imagens, eventos) é descartada; o texto dela, quando há, fica.
 * Publicações antigas são texto puro: viram um parágrafo por linha.
 */
declare(strict_types=1);

const RICO_HTML_MAX = 30000;

/** Valor exato de `font-family` permitido, pelo primeiro nome da fonte. */
const RICO_FONTES = [
    'arial' => 'Arial, Helvetica, sans-serif',
    'verdana' => 'Verdana, Geneva, sans-serif',
    'tahoma' => 'Tahoma, Geneva, sans-serif',
    'trebuchet ms' => 'Trebuchet MS, sans-serif',
    'georgia' => 'Georgia, serif',
    'times new roman' => 'Times New Roman, Times, serif',
    'courier new' => 'Courier New, Courier, monospace',
];
const RICO_PX = [13, 18, 24, 32];
const RICO_IGNORAR = ['script', 'style', 'head', 'iframe', 'object', 'embed', 'template', 'noscript'];
const RICO_BLOCOS = ['p', 'div', 'blockquote', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li'];

function rico_eh_formatado(string $s): bool
{
    return (bool) preg_match('/^\s*<(p|ul|ol|h2|h3)[\s>]/', $s);
}

function rico_de_texto_puro(string $s): string
{
    $linhas = explode("\n", str_replace(["\r\n", "\r"], "\n", $s));
    return implode('', array_map(
        fn ($l) => trim($l) === '' ? '<p><br></p>' : '<p>' . htmlspecialchars($l, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</p>',
        $linhas,
    ));
}

/** O texto que a pessoa lê, sem formatação (para contar caracteres, buscar e registrar na auditoria). */
function rico_texto(string $s): string
{
    if (!rico_eh_formatado($s)) {
        return $s;
    }
    $t = preg_replace(['~</(p|h2|h3|li)>~', '~<br\s*/?>~'], "\n", $s);
    $t = html_entity_decode(strip_tags((string) $t), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim((string) preg_replace("/\n{3,}/", "\n\n", str_replace("\xc2\xa0", ' ', $t)));
}

function rico_cor(?string $v): ?string
{
    $s = strtolower(trim((string) $v));
    if (preg_match('/^#([0-9a-f]{3})$/', $s, $m)) {
        return '#' . $m[1][0] . $m[1][0] . $m[1][1] . $m[1][1] . $m[1][2] . $m[1][2];
    }
    if (preg_match('/^#[0-9a-f]{6}$/', $s)) {
        return $s;
    }
    if (preg_match('/^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,\/]\s*([\d.]+)\s*)?\)$/', $s, $m)) {
        if (isset($m[4]) && (float) $m[4] === 0.0) {
            return null;
        }
        return sprintf('#%02x%02x%02x', min(255, (int) $m[1]), min(255, (int) $m[2]), min(255, (int) $m[3]));
    }
    return null;
}

function rico_px(string $v): ?int
{
    $s = strtolower(trim($v));
    $palavras = ['xx-small' => 13, 'x-small' => 13, 'small' => 13, 'large' => 18, 'x-large' => 24, 'xx-large' => 32, 'xxx-large' => 32];
    if (isset($palavras[$s])) {
        return $palavras[$s];
    }
    if (!preg_match('/^([\d.]+)(px|pt)$/', $s, $m)) {
        return null;
    }
    $px = $m[2] === 'pt' ? (float) $m[1] * (96 / 72) : (float) $m[1];
    return $px <= 14.5 ? 13 : ($px < 17.5 ? null : ($px < 21.5 ? 18 : ($px < 27.5 ? 24 : 32)));
}

/** Lê `style="a:b;c:d"` em pares minúsculos. */
function rico_estilos(DOMElement $e): array
{
    $saida = [];
    foreach (explode(';', $e->getAttribute('style')) as $par) {
        $p = explode(':', $par, 2);
        if (count($p) === 2) {
            $saida[strtolower(trim($p[0]))] = trim($p[1]);
        }
    }
    return $saida;
}

function rico_alinhar(DOMElement $e): string
{
    $a = strtolower(rico_estilos($e)['text-align'] ?? $e->getAttribute('align'));
    return in_array($a, ['center', 'right', 'justify'], true) ? $a : '';
}

function rico_esc(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Conteúdo em linha (texto, negrito, cor...) de um nó, já em HTML limpo. */
function rico_inline(DOMNode $n): string
{
    if ($n instanceof DOMText) {
        return rico_esc(str_replace("\xc2\xa0", ' ', $n->nodeValue ?? ''));
    }
    if (!($n instanceof DOMElement)) {
        return '';
    }
    $tag = strtolower($n->tagName);
    if (in_array($tag, RICO_IGNORAR, true)) {
        return '';
    }
    if ($tag === 'br') {
        return '<br>';
    }
    $dentro = '';
    foreach ($n->childNodes as $f) {
        $dentro .= rico_inline($f);
    }
    if ($dentro === '') {
        return '';
    }
    $envolver = function (string $t) use (&$dentro) {
        $dentro = "<$t>$dentro</$t>";
    };
    if ($tag === 'b' || $tag === 'strong') {
        $envolver('strong');
    }
    if ($tag === 'i' || $tag === 'em') {
        $envolver('em');
    }
    if ($tag === 'u') {
        $envolver('u');
    }
    if (in_array($tag, ['s', 'strike', 'del'], true)) {
        $envolver('s');
    }
    $st = rico_estilos($n);
    $peso = $st['font-weight'] ?? '';
    if (($peso === 'bold' || (is_numeric($peso) && (int) $peso >= 600)) && $tag !== 'b' && $tag !== 'strong') {
        $envolver('strong');
    }
    if (($st['font-style'] ?? '') === 'italic' && $tag !== 'i' && $tag !== 'em') {
        $envolver('em');
    }
    $deco = ($st['text-decoration'] ?? '') . ' ' . ($st['text-decoration-line'] ?? '');
    if (str_contains($deco, 'underline') && $tag !== 'u') {
        $envolver('u');
    }
    if (str_contains($deco, 'line-through') && !in_array($tag, ['s', 'strike', 'del'], true)) {
        $envolver('s');
    }
    $css = [];
    $cor = rico_cor($st['color'] ?? $n->getAttribute('color'));
    if ($cor) {
        $css[] = "color:$cor";
    }
    $fundo = rico_cor($st['background-color'] ?? null);
    if ($fundo) {
        $css[] = "background-color:$fundo";
    }
    $familia = strtolower(trim(explode(',', ($st['font-family'] ?? $n->getAttribute('face')))[0], " \t\"'"));
    if (isset(RICO_FONTES[$familia])) {
        $css[] = 'font-family:' . RICO_FONTES[$familia];
    }
    $tam = $st['font-size'] ?? ['1' => 'x-small', '2' => 'small', '4' => 'large', '5' => 'x-large', '6' => 'xx-large', '7' => 'xxx-large'][$n->getAttribute('size')] ?? '';
    $px = $tam !== '' ? rico_px($tam) : null;
    if ($px !== null && in_array($px, RICO_PX, true)) {
        $css[] = "font-size:{$px}px";
    }
    if ($css) {
        $dentro = '<span style="' . implode(';', $css) . '">' . $dentro . '</span>';
    }
    return $dentro;
}

/**
 * Blocos (parágrafo, título, listas) de uma lista de nós. Texto solto vira parágrafo.
 * @return string[] cada item é um bloco em HTML limpo
 */
function rico_blocos(iterable $nos): array
{
    $saida = [];
    $corrida = '';
    $fechar = function () use (&$saida, &$corrida) {
        if ($corrida !== '') {
            $saida[] = "<p>$corrida</p>";
        }
        $corrida = '';
    };
    foreach ($nos as $n) {
        if (!($n instanceof DOMElement)) {
            $corrida .= rico_inline($n);
            continue;
        }
        $tag = strtolower($n->tagName);
        if (in_array($tag, RICO_IGNORAR, true)) {
            continue;
        }
        if ($tag === 'ul' || $tag === 'ol') {
            $fechar();
            $itens = '';
            foreach ($n->childNodes as $li) {
                if (!($li instanceof DOMElement) || strtolower($li->tagName) !== 'li') {
                    continue;
                }
                $partes = [];
                foreach (rico_blocos($li->childNodes) as $b) {
                    $partes[] = preg_match('~^<p>(.*)</p>$~s', $b, $m) ? $m[1] : $b;
                }
                $a = rico_alinhar($li);
                $itens .= '<li' . ($a ? " style=\"text-align:$a\"" : '') . '>' . implode('<br>', $partes) . '</li>';
            }
            if ($itens !== '') {
                $saida[] = "<$tag>$itens</$tag>";
            }
        } elseif (in_array($tag, RICO_BLOCOS, true)) {
            $fechar();
            $a = rico_alinhar($n);
            $attr = $a ? " style=\"text-align:$a\"" : '';
            $dentro = rico_blocos($n->childNodes);
            $saidaTag = ($tag === 'h1' || $tag === 'h2') ? 'h2' : (preg_match('/^h[3-6]$/', $tag) ? 'h3' : 'p');
            if ($saidaTag !== 'p') {
                $texto = implode('', array_map(fn ($b) => preg_match('~^<p[^>]*>(.*)</p>$~s', $b, $m) ? $m[1] : $b, $dentro));
                $saida[] = "<$saidaTag$attr>$texto</$saidaTag>";
            } elseif (!$dentro) {
                // <p></p> sem nada dentro (sobra do navegador ao redor de listas) não é linha em branco.
                if ($n->hasChildNodes()) {
                    $saida[] = "<p$attr><br></p>";
                }
            } else {
                foreach ($dentro as $b) {
                    $saida[] = ($a && str_starts_with($b, '<p>')) ? "<p$attr>" . substr($b, 3) : $b;
                }
            }
        } else {
            $corrida .= rico_inline($n);
        }
    }
    $fechar();
    return $saida;
}

/** Devolve o HTML limpo, ou '' se não sobrou texto. Aceita HTML da tela ou texto puro antigo. */
function rico_limpar(string $entrada): string
{
    $origem = rico_eh_formatado($entrada) ? $entrada : rico_de_texto_puro($entrada);
    if (mb_strlen($origem) > RICO_HTML_MAX * 2) {
        return ''; // grande demais até para ser limpo: o chamador responde o erro de tamanho
    }
    if (!class_exists('DOMDocument')) {
        // Sem a extensão DOM: só texto, um parágrafo por linha (sem formatação, mas seguro).
        $blocos = rico_de_texto_puro(rico_texto($origem));
    } else {
        $dom = new DOMDocument();
        $anterior = libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="utf-8" ?><body>' . $origem . '</body>', LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($anterior);
        $body = $dom->getElementsByTagName('body')->item(0);
        $lista = $body ? rico_blocos(iterator_to_array($body->childNodes)) : [];
        // Sem linhas vazias no começo e no fim.
        $vazia = fn ($b) => (bool) preg_match('~^<p[^>]*>(<br>)*</p>$~', $b);
        while ($lista && $vazia($lista[0])) {
            array_shift($lista);
        }
        while ($lista && $vazia($lista[count($lista) - 1])) {
            array_pop($lista);
        }
        $blocos = implode('', $lista);
    }
    return trim(rico_texto($blocos)) === '' ? '' : $blocos;
}
