import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useResearchStore } from "@/lib/research/store";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function SettingsDialog({ open, onOpenChange }: Props) {
  const settings = useResearchStore((s) => s.settings);
  const updateSettings = useResearchStore((s) => s.updateSettings);
  const clearAll = useResearchStore((s) => s.clearAll);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Settings</DialogTitle>
          <DialogDescription>
            Connect DRS to your FastAPI + LangGraph backend.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="backend">Backend stream URL</Label>
            <Input
              id="backend"
              value={settings.backendUrl}
              onChange={(e) => updateSettings({ backendUrl: e.target.value })}
              placeholder="http://localhost:8001/api/research/stream"
            />
            <p className="text-xs text-muted-foreground">
              POST endpoint that streams Server-Sent Events. Leave the default
              to try the simulated stream.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              value={settings.model}
              onChange={(e) => updateSettings({ model: e.target.value })}
              placeholder="gemini-3.5-flash-lite"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <div className="text-sm font-medium">Auto-approve plans</div>
              <div className="text-xs text-muted-foreground">
                Skip the human-in-the-loop approval step.
              </div>
            </div>
            <Switch
              checked={settings.autoApprovePlan}
              onCheckedChange={(v) => updateSettings({ autoApprovePlan: v })}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-destructive/30 p-3">
            <div>
              <div className="text-sm font-medium">Clear all conversations</div>
              <div className="text-xs text-muted-foreground">
                Deletes all local research threads.
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-destructive border-destructive/40 hover:bg-destructive/10"
              onClick={() => {
                clearAll();
                toast.success("All conversations cleared");
                onOpenChange(false);
              }}
            >
              Clear
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
