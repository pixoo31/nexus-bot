export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-dark-300 text-white p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
      <p className="text-gray-400 mb-8">Last updated: January 1, 2026</p>
      <div className="space-y-6 text-gray-300 leading-relaxed">
        <section><h2 className="text-xl font-bold text-white mb-2">Data We Collect</h2><ul className="list-disc list-inside space-y-1"><li>Discord User IDs, usernames, and avatars</li><li>Server (Guild) IDs and names</li><li>Message content for AutoMod (not stored)</li><li>Economy and leveling progress</li><li>Command usage statistics</li></ul></section>
        <section><h2 className="text-xl font-bold text-white mb-2">How We Use Data</h2><p>Data is used solely to provide bot functionality. We do not sell, share, or monetize user data. AI conversations are used only to generate responses and are stored temporarily for conversation context.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">Data Retention</h2><p>Server data is retained as long as the bot is in your server. You can request data deletion by contacting us. AI conversation history can be cleared with /ai reset.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">Third Parties</h2><p>We use OpenAI for AI features, Stripe for payments, and Lavalink for music. Each has their own privacy policy.</p></section>
        <section><h2 className="text-xl font-bold text-white mb-2">Contact</h2><p>For data requests: privacy@nexusbot.gg</p></section>
      </div>
    </div>
  );
}
