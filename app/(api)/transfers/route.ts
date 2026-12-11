import { readJson, route } from "@/lib/http";
import { createTransfer } from "@/lib/transfers";
import { parseNewTransfer } from "@/lib/validation";

export const POST = route(async (request: Request) => {
  const input = parseNewTransfer(await readJson(request));
  return Response.json(await createTransfer(input), { status: 201 });
});
