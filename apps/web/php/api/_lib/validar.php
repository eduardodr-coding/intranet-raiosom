<?php
/**
 * Validação dos formulários no servidor, com as mesmas regras e mensagens dos schemas Zod de
 * @intranet/shared. O navegador já valida antes de enviar (para mostrar o erro na hora); aqui é a
 * barreira de verdade, porque quem chama a API pode não ser o nosso site.
 */
declare(strict_types=1);

final class Validador
{
    /** @var array<string,string> */
    public array $erros = [];

    /** Erro de campo para validações feitas fora do Validador (ex.: formato de endereço). */
    public function erroPublico(string $campo, string $msg): void
    {
        $this->erro($campo, $msg);
    }

    private function erro(string $campo, string $msg): void
    {
        $this->erros[$campo] ??= $msg;
    }

    private static function tamanho(string $s): int
    {
        return mb_strlen($s, 'UTF-8');
    }

    /** Texto obrigatório (trim), entre min e max caracteres. */
    public function texto(string $campo, ?string $valor, int $min, int $max, ?string $msgMin = null): string
    {
        $v = trim((string) $valor);
        if ($valor === null) {
            $this->erro($campo, $msgMin ?? 'Campo obrigatório');
        } elseif (self::tamanho($v) < $min) {
            $this->erro($campo, $msgMin ?? ($min <= 1 ? 'Campo obrigatório' : "Use pelo menos $min caracteres"));
        } elseif (self::tamanho($v) > $max) {
            $this->erro($campo, "Use no máximo $max caracteres");
        }
        return $v;
    }

    /** Texto opcional: vazio vira null. */
    public function opcional(string $campo, ?string $valor, int $max): ?string
    {
        $v = trim((string) $valor);
        if ($v === '') {
            return null;
        }
        if (self::tamanho($v) > $max) {
            $this->erro($campo, "Use no máximo $max caracteres");
        }
        return $v;
    }

    public function enum(string $campo, ?string $valor, array $opcoes, ?string $msg = null): string
    {
        if ($valor === null || !in_array($valor, $opcoes, true)) {
            $this->erro($campo, $msg ?? ($valor === null || $valor === '' ? 'Campo obrigatório' : 'Escolha uma das opções da lista'));
            return '';
        }
        return $valor;
    }

    /** @return string[] */
    public function lista(string $campo, array $valores, array $opcoes, string $msgVazia): array
    {
        foreach ($valores as $v) {
            if (!in_array($v, $opcoes, true)) {
                $this->erro($campo, 'Escolha uma das opções da lista');
                return [];
            }
        }
        $valores = array_values(array_unique($valores));
        if (count($valores) < 1) {
            $this->erro($campo, $msgVazia);
        }
        return $valores;
    }

    public function regex(string $campo, ?string $valor, string $padrao, string $msg): string
    {
        $v = trim((string) $valor);
        if (!preg_match($padrao, $v)) {
            $this->erro($campo, $msg);
        }
        return $v;
    }

    public function uuidOpcional(string $campo, ?string $valor, string $msg = 'Identificador inválido'): ?string
    {
        $v = trim((string) $valor);
        if ($v === '') {
            return null;
        }
        if (!eh_uuid($v)) {
            $this->erro($campo, $msg);
        }
        return $v;
    }

    public function emailOpcional(string $campo, ?string $valor): ?string
    {
        $v = trim((string) $valor);
        if ($v === '') {
            return null;
        }
        if (!filter_var($v, FILTER_VALIDATE_EMAIL) || self::tamanho($v) > 160) {
            $this->erro($campo, 'E-mail inválido');
        }
        return mb_strtolower($v);
    }

    /** Data e hora em ISO 8601 (o navegador manda já convertida). Devolve em UTC. */
    public function dataHora(string $campo, ?string $valor, string $msg): ?DateTimeImmutable
    {
        $v = trim((string) $valor);
        try {
            if ($v === '') {
                throw new Exception();
            }
            return (new DateTimeImmutable($v))->setTimezone(new DateTimeZone('UTC'));
        } catch (Throwable) {
            $this->erro($campo, $msg);
            return null;
        }
    }

    public function falhou(): bool
    {
        return $this->erros !== [];
    }

    /** Responde com os erros por campo, se houver. */
    public function responderSeFalhou(): void
    {
        if ($this->erros) {
            json(['erros' => $this->erros]);
        }
    }
}

/** Data do banco (UTC) para o formato do Postgres. */
function pg_data(DateTimeImmutable $d): string
{
    return $d->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s.vP');
}

/** "AAAA-MM-DD" -> fim desse dia no horário de Brasília (como o endOfDayInTz do front). */
function fim_do_dia_brasilia(string $dia): ?DateTimeImmutable
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dia)) {
        return null;
    }
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $dia, new DateTimeZone('America/Sao_Paulo'));
    return $d ? $d->setTime(23, 59, 59, 999000)->setTimezone(new DateTimeZone('UTC')) : null;
}

const TELEFONE = '/^[\d\s()+-]{8,20}$/';

/** Caminho interno seguro ("/convenios"), como caminhoInterno() de @intranet/shared. */
function caminho_interno(string $v): bool
{
    $proibido = fn (string $s) => str_contains($s, '\\') || preg_match('/[\x00-\x1f\x7f]/', $s);
    if (!str_starts_with($v, '/') || str_starts_with($v, '//') || $proibido($v)) {
        return false;
    }
    $d = rawurldecode($v);
    return !str_starts_with($d, '//') && !$proibido($d);
}
