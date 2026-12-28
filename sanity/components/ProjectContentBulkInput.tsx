"use client";

import { ImageIcon } from "@sanity/icons/Image";
import { Button, Card, Flex, Stack, Text, useToast } from "@sanity/ui";
import { useCallback, useRef, useState, type DragEvent } from "react";
import {
  insert,
  PatchEvent,
  setIfMissing,
  useClient,
  type ArrayOfObjectsInputProps,
} from "sanity";
import {
  classifyBulkImageFile,
  createProjectImageBlock,
} from "../lib/projectImageBulk";

const FILE_ACCEPT = "image/*,.heic,.heif";

export function ProjectContentBulkInput(props: ArrayOfObjectsInputProps) {
  const client = useClient({ apiVersion: "2024-01-01" });
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0 || props.readOnly) return;

      const accepted: File[] = [];
      for (const file of files) {
        if (classifyBulkImageFile(file).accepted) {
          accepted.push(file);
        } else {
          toast.push({
            status: "error",
            title: "Arquivo recusado",
            description: `${file.name} não é uma imagem.`,
          });
        }
      }

      if (accepted.length === 0) return;

      setBusy(true);
      try {
        for (const file of accepted) {
          try {
            const asset = await client.assets.upload("image", file, {
              filename: file.name,
            });
            props.onChange(
              PatchEvent.from([
                setIfMissing([]),
                insert([createProjectImageBlock(asset._id)], "after", [-1]),
              ]),
            );
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Falha no upload";
            toast.push({
              status: "error",
              title: "Upload falhou",
              description: `${file.name}: ${message}`,
            });
          }
        }
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [client, props, toast],
  );

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setDragging(false);
      if (event.dataTransfer.files.length > 0) {
        void ingestFiles(event.dataTransfer.files);
      }
    },
    [ingestFiles],
  );

  return (
    <Stack space={3}>
      <Card
        padding={3}
        radius={2}
        shadow={1}
        tone={dragging ? "primary" : "default"}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <Flex align="center" gap={3} wrap="wrap">
          <Text size={1}>
            Imagem: envie várias fotos de uma vez. Cada arquivo vira um bloco
            Imagem no fim do Conteúdo. O Texto Alternativo pode ser preenchido
            depois, mas é obrigatório para publicar.
          </Text>
          <Button
            icon={ImageIcon}
            text={busy ? "Enviando…" : "Enviar imagens"}
            tone="primary"
            disabled={busy || props.readOnly}
            onClick={() => inputRef.current?.click()}
          />
          <input
            ref={inputRef}
            type="file"
            accept={FILE_ACCEPT}
            multiple
            hidden
            disabled={busy || props.readOnly}
            onChange={(event) => {
              if (event.target.files) void ingestFiles(event.target.files);
            }}
          />
        </Flex>
      </Card>
      {props.renderDefault(props)}
    </Stack>
  );
}
