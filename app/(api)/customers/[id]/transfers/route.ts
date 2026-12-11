import { route } from "@/lib/http";
import { listCustomerTransfers } from "@/lib/transfers";
import { parseStatus } from "@/lib/validation";

export const GET = route(
  async (request: Request, { params }: RouteContext<"/customers/[id]/transfers">) => {
    const { id } = await params;
    const status = parseStatus(new URL(request.url).searchParams.get("status"));
    return Response.json(await listCustomerTransfers(id, status));
  },
);
