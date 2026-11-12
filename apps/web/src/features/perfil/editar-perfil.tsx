'use client';

import {
  formatTelefone,
  PERFIL_EMAIL_MAX,
  PERFIL_NOME_MAX,
  type SessionUser,
  validarPerfil,
} from '@intranet/shared';
import { Camera, LoaderCircle, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { TextField } from '@/components/ui/field';
import { toast } from '@/components/ui/toast';
import { atualizarPerfil } from '@/lib/actions/perfil';
import { IMAGEM_ORIGINAL_MAX_BYTES, tipoDeImagemAceito } from '@/lib/imagem';
import { EnquadrarFoto } from './enquadrar-foto';

type Foto = { tipo: 'manter' } | { tipo: 'remover' } | { tipo: 'nova'; blob: Blob; previa: string };

/** Botão "Editar perfil" e o formulário em janela (nome, e-mail, telefone e foto). */
export function EditarPerfil({ user }: { user: SessionUser }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Button variant="soft" size="sm" onClick={() => setAberto(true)}>
        <Pencil size={14} aria-hidden />
        Editar perfil
      </Button>
      {aberto ? <FormularioPerfil user={user} onFechar={() => setAberto(false)} /> : null}
    </>
  );
}

function FormularioPerfil({ user, onFechar }: { user: SessionUser; onFechar: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const inicial = {
    nome: user.nome,
    email: user.email ?? '',
    telefone: user.telefone ? formatTelefone(user.telefone) : '',
  };
  const [nome, setNome] = useState(inicial.nome);
  const [email, setEmail] = useState(inicial.email);
  const [telefone, setTelefone] = useState(inicial.telefone);
  const [foto, setFoto] = useState<Foto>({ tipo: 'manter' });
  const [escolhida, setEscolhida] = useState<File | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  // Libera a prévia da memória ao trocar de foto ou fechar.
  const previaAtual = foto.tipo === 'nova' ? foto.previa : null;
  useEffect(() => () => void (previaAtual && URL.revokeObjectURL(previaAtual)), [previaAtual]);

  const sujo =
    nome !== inicial.nome ||
    email !== inicial.email ||
    telefone !== inicial.telefone ||
    foto.tipo !== 'manter';

  const srcFoto =
    foto.tipo === 'nova' ? foto.previa : foto.tipo === 'remover' ? null : user.avatarUrl;
  const temFoto = srcFoto !== null;

  function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!tipoDeImagemAceito(arquivo.type)) {
      setErros((x) => ({ ...x, foto: 'Escolha uma imagem JPG, PNG ou WebP.' }));
      return;
    }
    if (arquivo.size > IMAGEM_ORIGINAL_MAX_BYTES) {
      setErros((x) => ({ ...x, foto: 'Imagem muito grande (máximo 10 MB).' }));
      return;
    }
    setErros(({ foto: _foto, ...resto }) => resto);
    setEscolhida(arquivo);
  }

  function aoEnquadrar(blob: Blob) {
    setFoto({ tipo: 'nova', blob, previa: URL.createObjectURL(blob) });
    setEscolhida(null);
  }

  async function salvar() {
    if (salvando) return;
    const novos = validarPerfil({ nome, email, telefone });
    setErros(novos);
    if (Object.keys(novos).length) return;

    const form = new FormData();
    form.set('nome', nome.trim());
    form.set('email', email.trim());
    form.set('telefone', telefone.trim());
    form.set('fotoAcao', foto.tipo);
    if (foto.tipo === 'nova') form.set('foto', foto.blob, 'foto.webp');

    setSalvando(true);
    try {
      const r = await atualizarPerfil(form);
      if (r.erros) {
        setErros(r.erros);
        return;
      }
      if (r.erro) {
        toast(r.erro, 'erro');
        return;
      }
      toast(r.ok ?? 'Perfil atualizado.');
      // Modo servidor: busca de novo o usuário. No site em páginas prontas a sessão é recarregada
      // sozinha depois de qualquer ação que grava.
      router.refresh();
      onFechar();
    } catch {
      toast('Não foi possível salvar. Tente de novo; se continuar, avise a TI.', 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onFechar}
      titulo="Editar perfil"
      descricao="Seus dados de contato. Seu usuário e seu perfil de acesso só a TI altera."
      protegerDescarte
      sujo={sujo}
      largura="max-w-[520px]"
      rodape={
        <>
          <Button variant="outline" onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={() => void salvar()} disabled={salvando || !sujo}>
            {salvando ? <LoaderCircle size={16} aria-hidden className="animate-spin" /> : null}
            {salvando ? 'Salvando…' : 'Salvar alterações'}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void salvar();
        }}
      >
        <div className="flex items-center gap-4">
          <Avatar nome={nome || user.nome} src={srcFoto} size={72} tone="accent" label="Sua foto" />
          <div className="flex min-w-0 flex-col items-start gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={salvando}
                onClick={() => input.current?.click()}
              >
                <Camera size={14} aria-hidden />
                {temFoto ? 'Trocar foto' : 'Escolher foto'}
              </Button>
              {temFoto ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={salvando}
                  onClick={() => setFoto({ tipo: 'remover' })}
                >
                  <Trash2 size={14} aria-hidden />
                  Remover
                </Button>
              ) : null}
            </div>
            <p className="text-[12px] text-muted">
              {foto.tipo === 'nova'
                ? 'Prévia da nova foto. Ela só vale depois de salvar.'
                : foto.tipo === 'remover'
                  ? 'A foto será removida ao salvar. Volta o avatar com suas iniciais.'
                  : temFoto
                    ? 'JPG, PNG ou WebP, até 10 MB.'
                    : 'Sem foto: aparecem as suas iniciais.'}
            </p>
            {foto.tipo !== 'manter' ? (
              <button
                type="button"
                className="text-[12px] font-medium text-primary-ink hover:underline"
                onClick={() => setFoto({ tipo: 'manter' })}
              >
                Desfazer
              </button>
            ) : null}
            {erros.foto ? (
              <p role="alert" className="text-[12px] font-medium text-danger-ink">
                {erros.foto}
              </p>
            ) : null}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={aoEscolher}
          />
        </div>

        <TextField
          id="perfil-nome"
          label="Nome completo"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={PERFIL_NOME_MAX}
          autoComplete="name"
          required
          erro={erros.nome}
        />
        <TextField
          id="perfil-email"
          label="E-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={PERFIL_EMAIL_MAX}
          autoComplete="email"
          placeholder="nome@raiosom.com.br"
          ajuda="Opcional. Serve para contato; o login continua sendo pelo seu usuário."
          erro={erros.email}
        />
        <TextField
          id="perfil-telefone"
          label="Telefone"
          type="tel"
          inputMode="tel"
          value={telefone}
          onChange={(e) => setTelefone(formatTelefone(e.target.value))}
          autoComplete="tel-national"
          placeholder="(51) 99999-8888"
          ajuda="Opcional. Com DDD, ou só o ramal."
          erro={erros.telefone}
        />
        {/* Enter nos campos envia; o botão de enviar de verdade fica no rodapé da janela. */}
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>
          Salvar
        </button>
      </form>

      <EnquadrarFoto
        arquivo={escolhida}
        onCancelar={() => setEscolhida(null)}
        onConfirmar={aoEnquadrar}
        onErro={(m) => {
          setErros((x) => ({ ...x, foto: m }));
          setEscolhida(null);
        }}
      />
    </Dialog>
  );
}
