import type { Tr } from "../appTypes.ts";
import { MENU, cartCount, cartTotal, type Cart, type ItemId } from "../lib/logic.ts";
import { nt } from "../components/OrderLines.tsx";

interface Props {
  T: Tr;
  cart: Cart;
  onChange: (id: ItemId, delta: 1 | -1) => void;
  onBack: () => void;
  onReview: () => void;
}

export default function Menu({ T, cart, onChange, onBack, onReview }: Props) {
  const has = cartCount(cart) > 0;
  return (
    <section className="screen active" id="screen-menu" aria-labelledby="menu-h">
      <div className="nav-row">
        <button type="button" className="back-btn" aria-label={T("back.toAbout")} onClick={onBack}>{T("back")}</button>
      </div>
      <h2 className="screen-title" id="menu-h" tabIndex={-1}>{T("menu.title")}</h2>

      <div className="infobox" style={{ marginTop: 12 }}>{T("menu.info")}</div>

      <div id="menu-list">
        {MENU.map(item => {
          const qty = cart[item.id] || 0;
          const name = T(`item.${item.id}`);
          return (
            <div className="menu-item" key={item.id}>
              <span className="emoji" aria-hidden="true">{item.emoji}</span>
              <div className="mi-info">
                <div className="mi-name">{name}{item.popular && <> <span className="tag-popular">{T("popular")}</span></>}</div>
                <div className="mi-price">{nt(item.price)}</div>
              </div>
              <div className="qty" role="group" aria-label={T("menu.qtyGroup", { name })}>
                <button type="button" data-dec={item.id} aria-label={T("menu.remove", { name })}
                        disabled={qty === 0} onClick={() => onChange(item.id, -1)}>−</button>
                <span className="count" id={`count-${item.id}`} aria-live="polite">{qty}</span>
                <button type="button" data-inc={item.id} aria-label={T("menu.add", { name })}
                        onClick={() => onChange(item.id, 1)}>+</button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cart-bar">
        <div className="cart-total-row">
          <span>{T("menu.cartTotal")}</span>
          <span className="amt" id="menu-cart-total">{nt(cartTotal(cart))}</span>
        </div>
        <button type="button" className="btn btn-green" id="btn-review" disabled={!has} onClick={onReview}>{T("menu.review")}</button>
        <p className="note-italic center" id="cart-hint" style={{ display: has ? "none" : "block" }}>{T("menu.hint")}</p>
      </div>
    </section>
  );
}
