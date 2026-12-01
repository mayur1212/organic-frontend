import { signInPath } from "@/lib/account";
import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { WebsiteLogoImage } from "./website-logo-image";
import { shop } from "@/lib/catalog";

export const footerPages = {
  about: { title: "About FreshBasket", body: "FreshBasket is a grocery storefront demo for fresh food, pantry staples and everyday essentials." },
  contact: { title: "Contact & feedback", body: "FreshBasket is a demo storefront. Customer support by phone, WhatsApp and email is unavailable in this preview." },
  faq: { title: "Frequently asked questions", body: "You can browse and add products to your cart as a guest. Create an account or sign in at checkout to place an order." },
  terms: { title: "Demo terms", body: "Orders placed here are simulations. The demo does not charge you or dispatch goods." },
  returns: { title: "Returns & refunds", body: "Demo orders do not involve a shipment or charge, so there are no real returns or refunds to process." },
  privacy: { title: "Demo privacy", body: "Your cart is saved in this browser. The store saves account, order and enquiry information to provide these services." },
  delivery: { title: "Delivery information", body: "Checkout displays the demo delivery charge. No physical deliveries are made from this storefront." },
  app: { title: "FreshBasket on mobile", body: "You can shop this responsive demo in your mobile browser. FreshBasket does not have a published mobile app or social accounts." },
};

const socialChannels = [
  { name: "Instagram", Icon: FaInstagram },
  { name: "Facebook", Icon: FaFacebookF },
  { name: "X (Twitter)", Icon: FaXTwitter },
  { name: "YouTube", Icon: FaYoutube },
];

const appStores = [
  { name: "Google Play", image: "/store/googlepay1.png" },
  { name: "App Store", image: "/store/googlepay2.png" },
  { name: "AppGallery", image: "/store/googlepay3.png" },
];

const contactChannels = [
  { name: "WhatsApp", value: "+918291578281", href: "https://wa.me/918291578281" },
  { name: "Phone", value: "+918291400315", href: "tel:+918291400315" },
  { name: "Email", value: "takkemayur456@gmail.com", href: "mailto:takkemayur456@gmail.com" },
];

export function ShopFooter({ logo }: { logo: string | null }) {
  return (
    <footer className="shop-footer">
      <div className="storefront-width">
        <div className="footer-grid">
          <div className="footer-identity">
            <Link href="/" className="brand" aria-label="FreshBasket home">
              {logo ? <WebsiteLogoImage image={logo} alt="" /> : <><span className="brand-icon" aria-hidden="true">✿</span> Fresh<span>Basket</span></>}
            </Link>
            <div>
              <h2>Social</h2>
              <ul className="footer-social" role="list">
                {socialChannels.map(({ name, Icon }) => (
                  <li key={name}>
                    <Link href="/info/app" aria-label={`${name} availability`}>
                      <Icon aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <nav aria-label="Know us">
            <h2>Know us</h2>
            <ul className="footer-links" role="list">
              <li><Link href="/info/about">About us</Link></li>
              <li><Link href="/info/contact">Feedback</Link></li>
              <li><Link href="/info/faq">FAQs</Link></li>
              <li><Link href="/coupon-offers" prefetch={false}>Coupon offers</Link></li>
              <li><Link href="/my-orders">My orders</Link></li>
            </ul>
          </nav>
          <nav aria-label="Policies">
            <h2>Policies</h2>
            <ul className="footer-links" role="list">
              <li><Link href="/info/terms">Terms &amp; conditions</Link></li>
              <li><Link href="/info/returns">Return policy</Link></li>
              <li><Link href="/info/privacy">Privacy policy</Link></li>
              <li><Link href="/info/delivery">Delivery information</Link></li>
            </ul>
          </nav>
          <div className="footer-support">
            <section className="footer-support-section">
              <h2>Download the app</h2>
              <ul className="footer-apps" role="list">
                {appStores.map(({ name, image }) => (
                  <li key={name}>
                    <Image src={image} alt={name} width={256} height={74} unoptimized />
                  </li>
                ))}
              </ul>
            </section>
            <section className="footer-support-section">
              <h2>Get in touch</h2>
              <ul className="footer-contacts" role="list">
                {contactChannels.map(({ name, value, href }) => (
                  <li key={name}>
                    <a href={href}>
                      <strong>{name}</strong>
                      <span>{value}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="footer-bottom-meta">
            <span>© {shop.name}</span>
            <Link href="/bulk-enquiry">Bulk order enquiry</Link>
            <Link href={signInPath}>Sign in</Link>
          </div>
          <div className="footer-payments">
            <span>We Accept :</span>
            <ul role="list">
              <li><Image src="/store/visa1.png" alt="Visa" width={128} height={82} unoptimized /></li>
              <li><Image src="/store/visa2.png" alt="Mastercard" width={128} height={82} unoptimized /></li>
              <li><Image src="/store/visa3.png" alt="American Express" width={128} height={82} unoptimized /></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
