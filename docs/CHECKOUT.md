# Checkout (since Dec 21, 2026)

The live site runs on GoHighLevel (Self-Made Hub). This repo is the backup copy.

Buy buttons on the sales page go to the GoHighLevel order form:

1. builttodelegate.com/checkout: "Your First 5 AI Hires" $97, optional $19 "AI Customer Service Assistant" bump. Paid through Stripe (connected to GoHighLevel).
2. /add-your-operations-manager: one-click $197 "AI Operations Manager" upsell.
3. /order-complete: sends buyers to /thank-you?order=complete (plus &plus=1 for upsell buyers).
4. /thank-you: downloads unlock on order=complete or a Stripe session_id; Meta Purchase + GA4 purchase fire there.

Buyer emails: Zapier workflow "BTD: GoHighLevel checkout buyer -> MailerLite buyer emails" (source in zapier-ghl-buyer-workflow.ts) adds buyers to the MailerLite buyer groups by charge amount.

The old Stripe payment links still work as a backup path.
