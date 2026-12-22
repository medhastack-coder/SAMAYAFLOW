import { toast } from 'sonner';
import { Download, FileText, MessageSquareQuote, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { usePortalFiles } from '../hooks';

export default function PortalFilesPage() {
  const query = usePortalFiles();
  return (
    <>
      <PageHeader
        title="Files & notes"
        description="Documents shared between you and your providers."
        actions={
          <Button variant="outline" onClick={() => toast.info('Uploads open the file picker in production')}>
            <Upload />
            Upload
          </Button>
        }
      />
      <QueryState query={query}>
        {({ files, note }) => (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <Card>
              <CardHeaderRow title="Documents" description={`${files.length} files`} />
              <CardContent>
                <StaggerGroup className="divide-y">
                  {files.map((f) => (
                    <StaggerItem key={f.id} className="flex items-center gap-3 py-3">
                      <span className="grid size-9 place-items-center rounded-md bg-muted">
                        <FileText className="size-4 text-muted-foreground" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{f.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Shared by {f.sharedBy} · {f.size}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={`Download ${f.name}`} onClick={() => toast.info(`Downloading ${f.name}`)}>
                        <Download />
                      </Button>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </CardContent>
            </Card>
            <Card className="h-fit">
              <CardHeaderRow title={`Note from ${note.from}`} action={<MessageSquareQuote className="size-4 text-muted-foreground" />} />
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">{note.text}</p>
              </CardContent>
            </Card>
          </div>
        )}
      </QueryState>
    </>
  );
}
