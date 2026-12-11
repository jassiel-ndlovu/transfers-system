import { route } from "@/lib/http";
import { getTransfer } from "@/lib/transfers";

export const GET = route(async (_request: Request, { params }: RouteContext<"/transfers/[id]">) => {
  const { id } = await params;
  return Response.json(await getTransfer(id));
});
