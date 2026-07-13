import { useRef, type ReactElement } from "react"
import { FileCode, FileJson, Image as ImageIcon, Link, Share2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface ShareHandlers {
  onCopyShareLink: () => void
  onImportFile: (file: File) => void
  onDownloadJson: () => void
  onDownloadPng: () => void
  onDownloadSvg: () => void
}

/** A hidden file input + a trigger, so any menu can offer "Import from file…". The
 *  input is rendered OUTSIDE portaled DropdownMenuContent (which unmounts on close). */
export function useImportFilePicker(onImportFile: (file: File) => void): {
  openPicker: () => void
  fileInput: ReactElement
} {
  const ref = useRef<HTMLInputElement>(null)
  const fileInput = (
    <input
      ref={ref}
      type="file"
      accept="application/json,.json"
      className="hidden"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) onImportFile(file)
        e.target.value = "" // allow re-picking the same file
      }}
    />
  )
  return { openPicker: () => ref.current?.click(), fileInput }
}

/** Renders the five share items so they can be reused inside another menu (mobile overflow). */
export function ShareMenuItems({
  onCopyShareLink,
  onDownloadJson,
  onDownloadPng,
  onDownloadSvg,
  openPicker,
}: Omit<ShareHandlers, "onImportFile"> & { openPicker: () => void }) {
  return (
    <>
      <DropdownMenuItem onSelect={onCopyShareLink}>
        <Link className="size-4" />
        Copy share link
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={openPicker}>
        <Upload className="size-4" />
        Import from file…
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onDownloadJson}>
        <FileJson className="size-4" />
        Download JSON
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onDownloadPng}>
        <ImageIcon className="size-4" />
        Download PNG
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onDownloadSvg}>
        <FileCode className="size-4" />
        Download SVG
      </DropdownMenuItem>
    </>
  )
}

/** Desktop toolbar dropdown. Trigger mirrors GraphWarningsMenu (raw ghost Button, not IconButton). */
export function ShareMenu({ onImportFile, ...items }: ShareHandlers) {
  const { openPicker, fileInput } = useImportFilePicker(onImportFile)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Share / export" className="max-sm:size-11">
            <Share2 className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <ShareMenuItems {...items} openPicker={openPicker} />
        </DropdownMenuContent>
      </DropdownMenu>
      {fileInput}
    </>
  )
}
