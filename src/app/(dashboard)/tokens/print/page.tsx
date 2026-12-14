import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import { canPrintTokens } from "@/lib/tokens/access";
import { TokenPrintingConsole } from "@/components/tokens/token-printing-console";

export default async function PrintTokensPage() {
  const user = await getCurrentUser();
  if (!canPrintTokens(user)) {
    redirect("/dashboard?error=unauthorized_module&module=Token%20Management");
  }

  return <TokenPrintingConsole />;
}
