import { NextRequest, NextResponse } from "next/server";
import { getAdminMessaging } from "@/lib/firebase-admin";
import { getAllProducts } from "@/lib/products";

const DEALS_MESSAGES = [
  { title: "Hot Deal Alert!", body: "Check out today's best tech deal — limited time offer!" },
  { title: "Price Drop!", body: "A top-rated product just got a big discount. Don't miss it!" },
  { title: "Today's Best Deal", body: "We found an amazing deal for you. Tap to see it!" },
  { title: "Flash Sale!", body: "Huge savings on tech — this deal won't last long!" },
  { title: "Deal of the Day", body: "Top pick at the lowest price. Check it out now!" },
];

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (Vercel Cron sends this automatically)
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const products = getAllProducts();
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    const randomMessage = DEALS_MESSAGES[Math.floor(Math.random() * DEALS_MESSAGES.length)];

    const messaging = getAdminMessaging();

    const message = {
      topic: "deals",
      notification: {
        title: randomMessage.title,
        body: `${randomProduct.title.slice(0, 80)}... — ${randomMessage.body}`,
      },
      webpush: {
        fcmOptions: {
          link: `/product/${randomProduct.slug}`,
        },
        notification: {
          icon: "/icon-192x192.png",
          badge: "/icon-192x192.png",
        },
      },
      data: {
        url: `/product/${randomProduct.slug}`,
      },
    };

    const response = await messaging.send(message);

    return NextResponse.json({
      success: true,
      messageId: response,
      product: randomProduct.title,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error("Send notification error:", errMsg);
    return NextResponse.json({ error: "Failed to send", details: errMsg }, { status: 500 });
  }
}
