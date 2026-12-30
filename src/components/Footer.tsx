import { Link } from "react-router-dom";
import ThemeAwareLogo from "@/components/ThemeAwareLogo";

const Footer = () => {
  return (
    <footer className="border-t border-border/60 bg-card/40 backdrop-blur-sm">
      <div className="container mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center">
              <ThemeAwareLogo className="h-9" />
            </Link>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Not just a WebView. Build native Android (APK/AAB) and iOS (IPA) apps with native bottom navigation, push notifications, and offline support.</p>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-foreground mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/#features" className="hover:text-primary transition-colors">Features</a></li>
              <li><a href="/#how-it-works" className="hover:text-primary transition-colors">How It Works?</a></li>
              <li><a href="/#pricing" className="hover:text-primary transition-colors">Pricing</a></li>
              <li><Link to="/builder" className="hover:text-primary transition-colors">App Builder</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-foreground mb-3">Legal &amp; Support</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link to="/help" className="hover:text-primary transition-colors">Help Center</Link></li>
              <li><a href="mailto:info@appfism.com" className="hover:text-primary transition-colors">info@appfism.com</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} <span className="notranslate" translate="no">APPFISM</span> (appfism.com). All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <a
              href="https://mehmetsalik.com"
              target="_blank"
              rel="noopener noreferrer"
              translate="no"
              className="font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent hover:opacity-85 transition-opacity"
            >
              <span className="notranslate" translate="no">Mehmet SALIK</span>
            </a>
            <span>Dijital Ekosistemi tarafından desteklenmektedir</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
