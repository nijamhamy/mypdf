// Runs automatically every minute and makes the site pick up new Blogger posts.
export default async () => {
    const base = process.env.URL ?? "https://mypdf.site";
    const secret = process.env.REVALIDATE_SECRET;

    if (!secret) {
        console.error("REVALIDATE_SECRET is not set");
        return;
    }

    try {
        const res = await fetch(`${base}/api/revalidate?secret=${encodeURIComponent(secret)}`);
        console.log("revalidate status:", res.status);
    } catch (err) {
        console.error("revalidate failed", err);
    }
};

export const config = {
    schedule: "*/5 * * * *", // every 5 minutes
};
