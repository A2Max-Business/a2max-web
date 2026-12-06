import Image from "next/image";
import Link from "next/link";
import {
  validateOrganicConfig,
  createOrganicClient,
  type PublicShowcaseArticleDTO,
} from "@/lib/organic";
import { isValidCover } from "@/lib/organic/cover";

interface BlogShowcaseSectionProps {
  /**
   * Optional injected articles (useful for testing and deterministic preview).
   */
  initialArticles?: PublicShowcaseArticleDTO[];
}

async function fetchShowcaseArticles(): Promise<PublicShowcaseArticleDTO[]> {
  try {
    const config = validateOrganicConfig();
    const client = createOrganicClient(config);
    return await client.getShowcaseArticles(4);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[A2Max BlogShowcase] Falha segura ao carregar vitrine (seção suprimida):", message);
    return [];
  }
}

function formatDate(isoDate?: string): string {
  if (!isoDate) return "";
  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

function ArticleCover({ article, sizes }: { article: PublicShowcaseArticleDTO; sizes: string }) {
  if (isValidCover(article.cover) && article.cover) {
    return (
      <Image
        src={article.cover.url}
        alt={article.cover.alt || article.title}
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
    );
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1220] to-[#172033] p-6 text-center">
      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-[#FF8A00]/20 bg-[#FF8A00]/10 text-[#FF8A00]">
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
          />
        </svg>
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5F3EC]/50">A2Max Editorial</span>
    </div>
  );
}

function hasCover(article: PublicShowcaseArticleDTO): boolean {
  return isValidCover(article.cover) && Boolean(article.cover);
}

function ArticleMeta({ article }: { article: PublicShowcaseArticleDTO }) {
  const formattedDate = formatDate(article.publishedAt);
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-[#F5F3EC]/60">
      {formattedDate && <span>{formattedDate}</span>}
      {formattedDate && article.readingTime ? <span aria-hidden="true">•</span> : null}
      {article.readingTime ? <span>{article.readingTime} min de leitura</span> : null}
    </div>
  );
}

function ArticleCard({
  article,
  size,
  badge,
}: {
  article: PublicShowcaseArticleDTO;
  size: "large" | "small";
  badge?: string;
}) {
  const large = size === "large";
  return (
    <article
      data-vitrine-cartao={size}
      className={`group flex h-full flex-col overflow-hidden rounded-3xl border bg-[#0F182A] transition-colors duration-300 ${
        large
          ? "border-[#FF8A00]/30 shadow-2xl shadow-[#FF8A00]/10 hover:border-[#FF8A00]/70"
          : "border-white/10 hover:border-[#FF8A00]/60"
      }`}
    >
      <Link
        href={`/blog/${article.slug}`}
        className="relative block aspect-[16/9] w-full overflow-hidden bg-[#070B14]"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ArticleCover article={article} sizes={large ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 33vw"} />
      </Link>
      <div className={`flex flex-1 flex-col gap-4 ${large ? "p-7 sm:p-9" : "p-6"}`}>
        {(badge || article.category?.name) && (
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span className="rounded-md bg-[#FF8A00] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0B1220]">
                {badge}
              </span>
            )}
            {article.category?.name && (
              <span className="rounded-md border border-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FF8A00]">
                {article.category.name}
              </span>
            )}
          </div>
        )}
        <h3
          className={`font-bold leading-snug text-white transition-colors group-hover:text-[#FF8A00] ${
            large ? "text-xl sm:text-2xl" : "line-clamp-3 text-lg"
          }`}
        >
          <Link href={`/blog/${article.slug}`}>{article.title}</Link>
        </h3>
        {article.excerpt && (
          <p
            className={`text-sm leading-relaxed text-[#F5F3EC]/70 ${large ? "line-clamp-3 sm:text-base" : "line-clamp-2"}`}
          >
            {article.excerpt}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <ArticleMeta article={article} />
          <Link
            href={`/blog/${article.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#FF8A00] hover:text-[#FFA033]"
            aria-label={`Ler matéria completa: ${article.title}`}
          >
            <span>Ler</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * BlogShowcaseSection — Server Component
 * Vitrine editorial conectada à API do A2 Organic Acquisition.
 * O desenho muda com a quantidade:
 * - 1 matéria: destaque de revista (capa grande + texto ao lado);
 * - 2 matérias: dois cartões grandes lado a lado, o 1º com o selo "Em destaque";
 * - 3 ou 4: destaque no topo e as demais em cartões com capa, lado a lado.
 * Se não houver artigos publicados ou ocorrer falha de rede, retorna estritamente null.
 */
export async function BlogShowcaseSection({ initialArticles }: BlogShowcaseSectionProps = {}) {
  const articles = initialArticles !== undefined ? initialArticles : await fetchShowcaseArticles();

  if (!articles || articles.length === 0) {
    return null;
  }

  const visible = articles.slice(0, 4);
  const layout = visible.length === 2 ? "dupla" : "destaque";
  const [featured, ...rest] = visible;
  const secondary = layout === "dupla" ? [] : rest.slice(0, 3);
  const secondaryGrid = secondary.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      id="blog-vitrine"
      aria-labelledby="blog-showcase-heading"
      data-vitrine-layout={layout}
      data-vitrine-secundarias={secondary.length}
      className="relative w-full overflow-hidden scroll-mt-20 border-y border-white/10 bg-[#070B14] py-20 text-white sm:py-24 lg:py-28"
    >
      {/* Faixa de luz laranja e textura de linhas: diferencia a seção editorial das demais seções escuras */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF8A00] to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-48 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[#FF8A00]/10 blur-[140px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:repeating-linear-gradient(90deg,#fff_0_1px,transparent_1px_120px)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        {/* Cabeçalho da Seção */}
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.25em] text-[#FF8A00]">
              <span className="h-px w-10 bg-[#FF8A00]" aria-hidden="true" />
              Blog A2Max · Inteligência &amp; Estratégia
            </div>
            <h2
              id="blog-showcase-heading"
              className="text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl md:text-5xl"
            >
              Visão editorial e método para operações de <span className="text-[#FF8A00]">alta performance</span>.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#F5F3EC]/75 sm:text-base">
              Análises sobre governança, automação, processos comerciais e aquisição orgânica produzidas pelo time
              executivo da A2Max.
            </p>
          </div>

          <div className="hidden shrink-0 md:block">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded border border-[#FF8A00] bg-transparent px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#FF8A00] transition-colors hover:bg-[#FF8A00] hover:text-[#0B1220] focus:outline-none focus:ring-2 focus:ring-[#FF8A00]"
            >
              <span>Ver todo o Blog</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>

        {layout === "dupla" ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {visible.map((article, index) => (
              <ArticleCard
                key={article.slug}
                article={article}
                size="large"
                badge={index === 0 ? "Em destaque" : undefined}
              />
            ))}
          </div>
        ) : (
        /* Matéria em destaque */
        <article
          data-vitrine-destaque
          className="group relative grid overflow-hidden rounded-3xl border border-[#FF8A00]/30 bg-[#0F182A] shadow-2xl shadow-[#FF8A00]/10 transition-colors duration-300 hover:border-[#FF8A00]/70 xl:grid-cols-12 xl:items-center"
        >
          <Link
            href={`/blog/${featured.slug}`}
            className={`relative block w-full overflow-hidden bg-[#070B14] xl:col-span-7 ${
              hasCover(featured) ? "" : "aspect-[16/9]"
            }`}
            tabIndex={-1}
            aria-hidden="true"
          >
            {hasCover(featured) && featured.cover ? (
              // Tamanho natural do arquivo: a capa aparece inteira, sem cortar o texto dela
              <Image
                src={featured.cover.url}
                alt={featured.cover.alt || featured.title}
                width={featured.cover.width || 1200}
                height={featured.cover.height || 675}
                sizes="(max-width: 1280px) 100vw, 60vw"
                priority
                className="block h-auto w-full transition-transform duration-700 group-hover:scale-[1.03]"
              />
            ) : (
              <ArticleCover article={featured} sizes="(max-width: 1024px) 100vw, 60vw" />
            )}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F182A]/70 via-transparent to-transparent xl:bg-gradient-to-r xl:from-transparent xl:via-transparent xl:to-[#0F182A]/80"
              aria-hidden="true"
            />
          </Link>

          <div className="flex flex-col justify-center gap-5 p-7 sm:p-10 xl:col-span-5 xl:p-12">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#FF8A00] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0B1220]">
                Em destaque
              </span>
              {featured.category?.name && (
                <span className="rounded-md border border-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FF8A00]">
                  {featured.category.name}
                </span>
              )}
            </div>

            <h3 className="text-2xl font-bold leading-tight text-white transition-colors group-hover:text-[#FF8A00] sm:text-3xl xl:text-[2.1rem]">
              <Link href={`/blog/${featured.slug}`}>{featured.title}</Link>
            </h3>

            {featured.excerpt && (
              <p className="line-clamp-4 text-sm leading-relaxed text-[#F5F3EC]/75 sm:text-base">{featured.excerpt}</p>
            )}

            <div className="flex flex-col gap-1 border-t border-white/10 pt-5">
              <span className="text-xs font-medium text-[#F5F3EC]/80">
                Por {featured.author?.name || "Redação A2Max"}
              </span>
              <ArticleMeta article={featured} />
            </div>

            <div>
              <Link
                href={`/blog/${featured.slug}`}
                className="inline-flex items-center gap-2 rounded bg-[#FF8A00] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#0B1220] transition-colors hover:bg-[#FFA033] focus:outline-none focus:ring-2 focus:ring-[#FF8A00] focus:ring-offset-2 focus:ring-offset-[#0F182A]"
                aria-label={`Ler matéria completa: ${featured.title}`}
              >
                <span>Ler matéria</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </article>
        )}

        {/* Demais matérias da vitrine */}
        {secondary.length > 0 && (
          <div className={`mt-8 grid grid-cols-1 gap-6 ${secondaryGrid}`}>
            {secondary.map((article) => (
              <ArticleCard key={article.slug} article={article} size="small" />
            ))}
          </div>
        )}

        {/* Botão Mobile para Acesso ao Blog */}
        <div className="mt-10 text-center md:hidden">
          <Link
            href="/blog"
            className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#FF8A00] bg-[#FF8A00]/10 px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-[#FF8A00] transition-colors hover:bg-[#FF8A00] hover:text-[#0B1220]"
          >
            <span>Ver todo o Blog</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
