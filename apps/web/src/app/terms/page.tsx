export default function TermsPage() {
  return (
    <div className="min-h-screen bg-dark-300 text-white p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-bold mb-2">Terms of Service</h1>
      <p className="text-gray-400 mb-8">Last updated: January 1, 2026</p>
      <div className="prose prose-invert max-w-none space-y-6 text-gray-300 leading-relaxed">
        <section><h2 className="text-xl font-bold text-white mb-2">1. Acceptance of Terms</h2><p>By inviting Nexus Bot to your server or using our dashboard, you agree to these Terms of Service. If you do not agree, do not use our services.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">2. Permitted Use</h2><p>You may use Nexus Bot for lawful purposes only. You agree not to use the bot to harass, spam, or harm other users, and not to attempt to exploit or abuse the bot's systems.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">3. Premium Services</h2><p>Premium subscriptions are billed monthly or yearly. Refunds are handled on a case-by-case basis. We reserve the right to revoke premium access for violations of these terms.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">4. Data & Privacy</h2><p>We collect minimal data necessary for the bot to function. See our Privacy Policy for details. We do not sell your data to third parties.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">5. Termination</h2><p>We reserve the right to terminate access to our services for any user who violates these terms, at our sole discretion.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">6. Contact</h2><p>For questions, contact us at support@nexusbot.gg or join our Discord server.</p></section>
      </div>
    </div>
  );
}
