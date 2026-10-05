-- Convênio: sai a sigla (era só o texto do ícone), entra a logo enviada pelo painel.
ALTER TABLE "convenios" DROP COLUMN "sigla";
ALTER TABLE "convenios" ADD COLUMN "logo_key" VARCHAR(200);
