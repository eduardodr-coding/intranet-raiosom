import { z } from 'zod';

/**
 * Mensagens de validação em português do Brasil para tudo que não traz mensagem própria no
 * schema. Sem isto os formulários mostravam o texto padrão do Zod em inglês ("Too small: expected
 * string to have >=3 characters"). Mensagens escritas nos schemas continuam valendo.
 */
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

z.config({
  customError: (iss) => {
    const tipo = iss.origin;
    switch (iss.code) {
      case 'invalid_type':
        return iss.input === undefined || iss.input === null
          ? 'Campo obrigatório'
          : 'Valor inválido';
      case 'too_small': {
        const min = Number(iss.minimum);
        if (tipo === 'string') {
          return min <= 1
            ? 'Campo obrigatório'
            : `Use pelo menos ${min} ${plural(min, 'caractere', 'caracteres')}`;
        }
        if (tipo === 'array') {
          return `Escolha pelo menos ${min} ${plural(min, 'opção', 'opções')}`;
        }
        return `O valor mínimo é ${min}`;
      }
      case 'too_big': {
        const max = Number(iss.maximum);
        if (tipo === 'string') {
          return `Use no máximo ${max} ${plural(max, 'caractere', 'caracteres')}`;
        }
        if (tipo === 'array') {
          return `Escolha no máximo ${max} ${plural(max, 'opção', 'opções')}`;
        }
        return `O valor máximo é ${max}`;
      }
      case 'invalid_format':
        if (iss.format === 'email') return 'E-mail inválido';
        if (iss.format === 'url') return 'Endereço inválido';
        if (iss.format === 'uuid') return 'Identificador inválido';
        return 'Formato inválido';
      case 'invalid_value':
        return 'Escolha uma das opções da lista';
      default:
        return undefined;
    }
  },
});
