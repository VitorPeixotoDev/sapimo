import { PlatformMark } from "@/components/shop/platform-mark";
import {
  autographCheckoutUrl,
  formatBrl,
  shopChannelOption,
} from "@/lib/shop/channels";
import type { ShopChannel } from "@/lib/shop/types";

export function BookSaleLinks({
  title,
  channels,
}: {
  title: string;
  channels: ShopChannel[];
}) {
  if (channels.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-ink/60">
        Este livro ainda não tem links de venda.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {channels.map((channel) => {
        const option = shopChannelOption(channel.kind);
        const href =
          channel.kind === "autografado"
            ? autographCheckoutUrl(
                channel.whatsapp,
                title,
                formatBrl(channel.priceCents),
              )
            : channel.url;
        return (
          <li key={channel.kind}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/80 px-3 py-3 text-sm font-medium text-ink transition hover:bg-white"
            >
              <PlatformMark kind={channel.kind} />
              <span className="min-w-0">
                <span className="block truncate">{option.label}</span>
                {channel.kind === "autografado" ? (
                  <span className="block truncate text-xs font-normal text-ink/55">
                    R$ {formatBrl(channel.priceCents)} · WhatsApp
                  </span>
                ) : null}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
