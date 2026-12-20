import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { POST_AS_SELF } from "@/hooks/usePostAs";
import type { AdminUser } from "@/types";

type PostAsPickerProps = { teams: AdminUser[]; value: string; onChange: (value: string) => void };

/** Admins only: publish as yourself or as one of the team accounts (logged). */
export function PostAsPicker({ teams, value, onChange }: PostAsPickerProps) {
  return (
    <Card>
      <CardContent className="space-y-2 pt-5">
        <Label htmlFor="post-as">Post as</Label>
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id="post-as">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={POST_AS_SELF}>Yourself</SelectItem>
            {teams.map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.name} (@{team.username}) · Team
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Posting as a team account shows a Team badge and is recorded in the admin activity log.</p>
      </CardContent>
    </Card>
  );
}
