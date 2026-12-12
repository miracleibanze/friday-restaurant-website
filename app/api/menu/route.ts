import { NextRequest, NextResponse } from "next/server";
import type { QueryFilter } from "mongoose";
import {
  ensureMenuDatabaseConnected,
  getMenuItems,
  serializeMenuItem,
} from "@/lib/menu-catalog";
import { MenuItem, type MenuItemFields } from "@/lib/models/menu-item";

const categoryLegacyPatterns: Record<string, RegExp> = {
  chicken: /chicken|beef|chips masala|shuaima|wrap/i,
  fish: /fish/i,
  burgers: /burger/i,
};

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const paginated =
      params.has("page") ||
      params.has("pageSize") ||
      params.has("category") ||
      params.has("search");
    const category = params.get("category")?.trim().toLowerCase() ?? "";
    const search = params.get("search")?.trim().slice(0, 100) ?? "";
    const requestedPage = Math.max(
      1,
      Number.parseInt(params.get("page") ?? "1", 10) || 1,
    );
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(params.get("pageSize") ?? "9", 10) || 9),
    );

    if (category && category !== "all" && !categoryLegacyPatterns[category]) {
      return NextResponse.json({ error: "Unknown menu category." }, { status: 400 });
    }

    if (paginated) {
      await ensureMenuDatabaseConnected();
      const filters: QueryFilter<MenuItemFields>[] = [];
      if (category && category !== "all") {
        const categoryRegex = new RegExp(`^${escapeRegex(category)}$`, "i");
        const legacyPattern = categoryLegacyPatterns[category];
        filters.push({
          $or: [
            { category: categoryRegex },
            { "category.name": categoryRegex },
            { category: { $exists: false }, name: legacyPattern },
            { category: null, name: legacyPattern },
          ],
        });
      }
      if (search) {
        const searchRegex = new RegExp(escapeRegex(search), "i");
        filters.push({
          $or: [
            { name: searchRegex },
            { description: searchRegex },
            { longDescription: searchRegex },
          ],
        });
      }

      const query: QueryFilter<MenuItemFields> =
        filters.length > 0 ? { $and: filters } : {};
      const total = await MenuItem.countDocuments(query);
      const pages = Math.ceil(total / pageSize);
      const page = Math.min(requestedPage, Math.max(1, pages));
      const items = await MenuItem.find(query)
        .sort({ createdAt: 1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean();
      return NextResponse.json({
        items: items.map(serializeMenuItem),
        total,
        page,
        pageSize,
        pages,
      });
    }

    const items = await getMenuItems();
    return NextResponse.json({ items: items.map(serializeMenuItem) });
  } catch (error) {
    console.error("Could not load menu.", error);
    return NextResponse.json({ error: "Could not load the menu." }, { status: 500 });
  }
}
