import { NextResponse } from "next/server";
import { XMLParser } from "fast-xml-parser";

const PLEX_BASE_URL = process.env.PLEX_BASE_URL!;
const PLEX_TOKEN = process.env.PLEX_TOKEN!;
const LIBRARY_SECTION_ID = process.env.PLEX_LIBRARY_SECTION_ID!;

export async function POST(request: Request) {
    try {
        const { id } = await request.json();

        if (!id) {
            return NextResponse.json(
                { error: "Missing tmdb id" },
                { status: 400 }
            );
        }

        // Query Plex library
        const plexUrl =
            `${PLEX_BASE_URL}/library/sections/${LIBRARY_SECTION_ID}/all` +
            `?X-Plex-Token=${PLEX_TOKEN}`;

        const plexResponse = await fetch(plexUrl, {
            headers: { Accept: "application/xml" },
        });

        if (!plexResponse.ok) {
            throw new Error("Failed to fetch Plex library");
        }

        const xml = await plexResponse.text();

        const parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: "",
        });

        const data = parser.parse(xml);

        const items = data?.MediaContainer?.Metadata ?? [];

        // Find item by TMDB id
        const match = items.find((item: any) =>
            item?.Guid?.some?.(
                (g: any) =>
                    g.id === `tmdb://${id}`
            )
        );

        if (!match) {
            return NextResponse.json({ link: null });
        }

        const ratingKey = match.ratingKey;

        // Build plex:// deep link
        const link = `plex://preplay/?metadataKey=${ratingKey}`;

        return NextResponse.json({ link });
    } catch (error) {
        console.error("Error generating Plex link:", error);
        return NextResponse.json(
            { error: "Failed to generate Plex link" },
            { status: 500 }
        );
    }
}
