import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useForm } from 'react-hook-form';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import RedoRoundedIcon from '@mui/icons-material/RedoRounded';
import FormatAlignLeftRoundedIcon from '@mui/icons-material/FormatAlignLeftRounded';
import FormatAlignCenterRoundedIcon from '@mui/icons-material/FormatAlignCenterRounded';
import FormatAlignRightRoundedIcon from '@mui/icons-material/FormatAlignRightRounded';
import TextFieldsRoundedIcon from '@mui/icons-material/TextFieldsRounded';

import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useToast } from '@/shared/hooks/useToast';
import { API_URL, MEME_CATEGORIES } from '@/shared/config/constants';
import { createMeme, getMemeTemplates } from '@/features/memes/services/memeService';

const MAX_UPLOAD_SIZE = 15 * 1024 * 1024;
const TEMPLATE_PAGE_SIZE = 6;
const MEME_TEXT_LIMIT = 80;
const MAX_TEXT_LAYERS = 5;
const TEXT_FONT_FAMILIES = {
  impact: 'Impact, "Arial Black", sans-serif',
  arial: 'Arial, "Arial Black", sans-serif',
  georgia: 'Georgia, serif',
  courier: '"Courier New", monospace',
};

function createInitialTextLayers() {
  return [
    {
      id: 'top', label: 'Top text', text: '', x: 50, y: 10,
      font: 'impact', size: 7, color: '#ffffff', strokeColor: '#111111', outlineWidth: 14,
      align: 'center', rotation: 0,
    },
    {
      id: 'bottom', label: 'Bottom text', text: '', x: 50, y: 90,
      font: 'impact', size: 7, color: '#ffffff', strokeColor: '#111111', outlineWidth: 14,
      align: 'center', rotation: 0,
    },
  ];
}

function mimeTypeForFile(file) {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const extensionMimeType = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  }[extension] || '';
  const acceptedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (file.type) return acceptedMimeTypes.includes(file.type) ? file.type : '';
  return extensionMimeType;
}

async function imageUrlToDataUrl(url) {
  const proxyUrl = `${API_URL}/api/ai/proxy-image?url=${encodeURIComponent(url)}`;
  const response = await fetch(proxyUrl);
  if (!response.ok) throw new Error('That template image could not be loaded. Please choose another.');

  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The template image could not be prepared.'));
    reader.readAsDataURL(blob);
  });
}

function wrapCanvasText(context, text, maxWidth) {
  const words = text.trim().toUpperCase().split(/\s+/u);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function renderMemeImage(dataUrl, textLayers) {
  if (!textLayers.some((layer) => layer.text.trim())) return dataUrl;

  const image = new Image();
  const loadedImage = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('The selected image could not be opened.'));
  });
  image.src = dataUrl;
  await loadedImage;

  const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the meme image.');

  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  textLayers.forEach((layer) => {
    if (!layer.text.trim()) return;

    const fontSize = Math.max(1, Math.round(canvas.width * Number(layer.size || 7) / 100));
    const lineHeight = fontSize * 1.08;
    const maxWidth = canvas.width * 0.88;
    context.font = `900 ${fontSize}px ${TEXT_FONT_FAMILIES[layer.font] || TEXT_FONT_FAMILIES.impact}`;
    const lines = wrapCanvasText(context, layer.text, maxWidth).slice(0, 4);
    const x = canvas.width * Number(layer.x) / 100;
    const y = canvas.height * Number(layer.y) / 100;
    const strokeWidth = fontSize * Number(layer.outlineWidth || 0) / 100;
    const textOriginX = layer.align === 'left'
      ? -maxWidth / 2
      : layer.align === 'right'
        ? maxWidth / 2
        : 0;

    context.save();
    context.translate(x, y);
    context.rotate(Number(layer.rotation || 0) * Math.PI / 180);
    context.textAlign = layer.align || 'center';
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    context.lineWidth = strokeWidth;
    context.strokeStyle = layer.strokeColor || '#111111';
    context.fillStyle = layer.color || '#ffffff';

    lines.forEach((line, index) => {
      const lineY = (index - (lines.length - 1) / 2) * lineHeight;
      if (strokeWidth > 0) context.strokeText(line, textOriginX, lineY, maxWidth);
      context.fillText(line, textOriginX, lineY, maxWidth);
    });
    context.restore();
  });

  return canvas.toDataURL('image/jpeg', 0.92);
}

function TemplateTile({ template, selected, onSelect }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Use ${template.name} template`}
      onClick={() => onSelect(template)}
      className={`group min-w-0 overflow-hidden rounded-2xl border text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 ${
        selected
          ? 'border-primary-500 bg-primary-500/5 shadow-sm ring-2 ring-primary-500/20'
          : 'border-base-300 bg-base-100 hover:-translate-y-0.5 hover:border-primary-500/45 hover:shadow-md'
      }`}
    >
      <span className="relative block h-24 overflow-hidden bg-base-200 sm:h-28">
        {imageFailed ? (
          <span className="flex h-full flex-col items-center justify-center gap-1 text-xs text-base-content/45">
            <ImageRoundedIcon fontSize="small" aria-hidden="true" /> Preview unavailable
          </span>
        ) : (
          <img
            src={template.url}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
            referrerPolicy="no-referrer"
          />
        )}
        {selected && (
          <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-primary-500 text-white shadow-md">
            <CheckCircleRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="block truncate px-2.5 py-2 text-xs font-semibold text-base-content sm:px-3 sm:text-[13px]">
        {template.name}
      </span>
    </button>
  );
}

function MemePreview({
  source,
  textLayers,
  activeTextId,
  isGif,
  disabled,
  onClear,
  previewFrameRef,
  onTextPointerDown,
  onTextPointerMove,
  onTextPointerUp,
  onTextKeyDown,
}) {
  const imageRef = useRef(null);
  const [previewWidth, setPreviewWidth] = useState(0);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return undefined;
    const measure = () => setPreviewWidth(image.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(image);
    return () => observer.disconnect();
  }, [source]);

  return (
    <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-200/75">
      <div className="flex items-center justify-between gap-3 border-b border-base-300 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-base-content/70">
          <ImageRoundedIcon sx={{ fontSize: 17 }} className="text-primary-500" aria-hidden="true" />
          <span className="truncate">Live preview</span>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-base-content/55 transition hover:bg-base-300 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" /> Clear
        </button>
      </div>
      <div className="flex min-h-32 items-center justify-center overflow-hidden bg-base-300/50 p-2 sm:min-h-36">
        <div
          ref={previewFrameRef}
          className="relative inline-block max-w-full align-middle"
        >
          <img
            ref={imageRef}
            src={source}
            alt="Selected meme image preview"
            onLoad={() => setPreviewWidth(imageRef.current?.getBoundingClientRect().width || 0)}
            className="block max-h-52 max-w-full rounded-xl object-contain sm:max-h-60"
          />
          {!isGif && textLayers.map((layer) => layer.text.trim() && (
            <button
              key={layer.id}
              type="button"
              disabled={disabled}
              aria-label={`${layer.label}: drag to reposition`}
              aria-pressed={activeTextId === layer.id}
              onPointerDown={(event) => onTextPointerDown(event, layer.id)}
              onPointerMove={onTextPointerMove}
              onPointerUp={onTextPointerUp}
              onPointerCancel={onTextPointerUp}
              onKeyDown={(event) => onTextKeyDown(event, layer.id)}
              className={`absolute m-0 border-0 bg-transparent p-0 font-black leading-[1.05] outline-none [text-shadow:0_1px_2px_rgba(0,0,0,0.55)] ${
                activeTextId === layer.id ? 'z-10 ring-1 ring-primary-500 ring-offset-2 ring-offset-transparent' : ''
              }`}
              style={{
                left: `${layer.x}%`,
                top: `${layer.y}%`,
                width: '88%',
                maxWidth: '88%',
                transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                fontFamily: TEXT_FONT_FAMILIES[layer.font] || TEXT_FONT_FAMILIES.impact,
                fontSize: `${Math.max(1, previewWidth * Number(layer.size) / 100)}px`,
                textTransform: 'uppercase',
                color: layer.color,
                textAlign: layer.align,
                WebkitTextStroke: `${Math.max(0, previewWidth * Number(layer.size) * Number(layer.outlineWidth) / 10000)}px ${layer.strokeColor}`,
                overflowWrap: 'anywhere',
                touchAction: 'none',
                cursor: 'grab',
                userSelect: 'none',
              }}
            >
              {layer.text}
            </button>
          ))}
        </div>
      </div>
      {isGif && (
        <p className="flex items-start gap-2 border-t border-base-300 px-3.5 py-2.5 text-xs leading-5 text-base-content/60">
          <InfoOutlinedIcon sx={{ fontSize: 16 }} className="mt-0.5 shrink-0 text-primary-500" aria-hidden="true" />
          Animated GIFs keep their animation and publish without baked-in text.
        </p>
      )}
    </div>
  );
}

function TextStyleEditor({
  layers,
  activeLayerId,
  onSelectLayer,
  onChangeLayer,
  onAddLayer,
  onRemoveLayer,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  disabled,
}) {
  const activeLayer = layers.find((layer) => layer.id === activeLayerId) || layers[0];
  const extraLayers = layers.filter((layer) => layer.id !== 'top' && layer.id !== 'bottom');

  return (
    <div className="rounded-2xl border border-base-300 bg-base-200/35 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold">Text styling</h3>
          <p className="mt-0.5 truncate text-[11px] text-base-content/50">Drag text on the preview to position it</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={disabled || !canUndo}
            aria-label="Undo text edit"
            title="Undo"
            className="grid h-8 w-8 place-items-center rounded-lg border border-base-300 bg-base-100 text-base-content/65 transition hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <UndoRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={disabled || !canRedo}
            aria-label="Redo text edit"
            title="Redo"
            className="grid h-8 w-8 place-items-center rounded-lg border border-base-300 bg-base-100 text-base-content/65 transition hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RedoRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onAddLayer}
            disabled={disabled || layers.length >= MAX_TEXT_LAYERS}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary-500 px-2.5 text-[11px] font-bold text-white transition hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <AddRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" /> Add text
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {layers.map((layer) => (
          <span
            key={layer.id}
            className={`inline-flex min-h-7 items-center rounded-full border text-[11px] font-bold transition ${
              activeLayer?.id === layer.id
                ? 'border-primary-500 bg-primary-500/10 text-primary-600'
                : 'border-base-300 bg-base-100 text-base-content/60 hover:border-primary-500/40'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectLayer(layer.id)}
              aria-pressed={activeLayer?.id === layer.id}
              className="min-h-7 rounded-full px-2.5"
            >
              {layer.label}
            </button>
            {layer.id !== 'top' && layer.id !== 'bottom' && (
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove ${layer.label}`}
                onClick={() => onRemoveLayer(layer.id)}
                className="mr-1 grid h-4 w-4 place-items-center rounded-full hover:bg-base-300 disabled:cursor-not-allowed"
              >
                <DeleteOutlineRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
              </button>
            )}
          </span>
        ))}
      </div>

      {extraLayers.map((layer) => (
        <div key={`${layer.id}-input`} className="mt-2">
          <label htmlFor={`meme-text-${layer.id}`} className="sr-only">{layer.label}</label>
          <input
            id={`meme-text-${layer.id}`}
            value={layer.text}
            maxLength={MEME_TEXT_LIMIT}
            disabled={disabled}
            onFocus={() => onSelectLayer(layer.id)}
            onChange={(event) => onChangeLayer(layer.id, { text: event.target.value.slice(0, MEME_TEXT_LIMIT) })}
            placeholder={`${layer.label} · up to ${MEME_TEXT_LIMIT} characters`}
            className="min-h-9 w-full rounded-xl border border-base-300 bg-base-100 px-3 text-xs text-base-content placeholder:text-base-content/40 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
          />
        </div>
      ))}

      {activeLayer && (
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-base-300 pt-3">
          <label className="min-w-0 text-[11px] font-semibold text-base-content/60">
            Font
            <select
              value={activeLayer.font}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { font: event.target.value })}
              className="mt-1 min-h-9 w-full rounded-lg border border-base-300 bg-base-100 px-2 text-xs font-semibold text-base-content focus:border-primary-500 focus:outline-none"
            >
              <option value="impact">Impact</option>
              <option value="arial">Arial Black</option>
              <option value="georgia">Georgia</option>
              <option value="courier">Courier New</option>
            </select>
          </label>

          <div className="min-w-0 text-[11px] font-semibold text-base-content/60">
            Alignment
            <div className="mt-1 flex min-h-9 rounded-lg border border-base-300 bg-base-100 p-0.5">
              {[
                ['left', FormatAlignLeftRoundedIcon, 'Align left'],
                ['center', FormatAlignCenterRoundedIcon, 'Align center'],
                ['right', FormatAlignRightRoundedIcon, 'Align right'],
              ].map(([value, Icon, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeLayer(activeLayer.id, { align: value })}
                  aria-label={label}
                  aria-pressed={activeLayer.align === value}
                  className={`grid flex-1 place-items-center rounded-md transition ${activeLayer.align === value ? 'bg-primary-500/10 text-primary-600' : 'text-base-content/55 hover:text-base-content'}`}
                >
                  <Icon sx={{ fontSize: 18 }} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          <label className="min-w-0 text-[11px] font-semibold text-base-content/60">
            Size <span className="float-right tabular-nums">{activeLayer.size}%</span>
            <input
              type="range"
              min="3"
              max="14"
              step="0.5"
              value={activeLayer.size}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { size: Number(event.target.value) })}
              className="mt-2 block h-4 w-full accent-primary-500"
            />
          </label>

          <label className="min-w-0 text-[11px] font-semibold text-base-content/60">
            Rotation <span className="float-right tabular-nums">{activeLayer.rotation}°</span>
            <input
              type="range"
              min="-30"
              max="30"
              step="1"
              value={activeLayer.rotation}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { rotation: Number(event.target.value) })}
              className="mt-2 block h-4 w-full accent-primary-500"
            />
          </label>

          <label className="flex min-w-0 items-center justify-between gap-2 text-[11px] font-semibold text-base-content/60">
            Text color
            <input
              type="color"
              value={activeLayer.color}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { color: event.target.value })}
              aria-label="Text color"
              className="h-8 w-10 cursor-pointer rounded-md border border-base-300 bg-base-100 p-1 disabled:cursor-not-allowed"
            />
          </label>

          <label className="flex min-w-0 items-center justify-between gap-2 text-[11px] font-semibold text-base-content/60">
            Outline color
            <input
              type="color"
              value={activeLayer.strokeColor}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { strokeColor: event.target.value })}
              aria-label="Outline color"
              className="h-8 w-10 cursor-pointer rounded-md border border-base-300 bg-base-100 p-1 disabled:cursor-not-allowed"
            />
          </label>

          <label className="col-span-2 min-w-0 text-[11px] font-semibold text-base-content/60">
            Outline strength <span className="float-right tabular-nums">{activeLayer.outlineWidth}%</span>
            <input
              type="range"
              min="0"
              max="24"
              step="1"
              value={activeLayer.outlineWidth}
              disabled={disabled}
              onChange={(event) => onChangeLayer(activeLayer.id, { outlineWidth: Number(event.target.value) })}
              className="mt-2 block h-4 w-full accent-primary-500"
            />
          </label>
        </div>
      )}
    </div>
  );
}

const MemeStudio = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [textLayers, setTextLayers] = useState(createInitialTextLayers);
  const textLayersRef = useRef(textLayers);
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const dragRef = useRef(null);
  const previewFrameRef = useRef(null);
  const [, setHistoryVersion] = useState(0);
  const [activeTextId, setActiveTextId] = useState('top');
  const [isTextEditorOpen, setIsTextEditorOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesError, setTemplatesError] = useState(false);
  const [templatePage, setTemplatePage] = useState(0);
  const [templateRetry, setTemplateRetry] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { title: '', tags: [] }, mode: 'onSubmit' });

  useEffect(() => {
    let active = true;
    setTemplatesLoading(true);
    setTemplatesError(false);

    getMemeTemplates()
      .then((data) => {
        if (!active) return;
        setTemplates(Array.isArray(data) ? data.slice(0, 100) : []);
        setTemplatePage(0);
      })
      .catch(() => {
        if (active) setTemplatesError(true);
      })
      .finally(() => {
        if (active) setTemplatesLoading(false);
      });

    return () => { active = false; };
  }, [templateRetry]);

  const onDrop = useCallback((files) => {
    const file = files[0];
    if (!file) return;
    const mimeType = mimeTypeForFile(file);
    if (!mimeType) {
      showToast('Use a JPEG, PNG, WebP, or GIF image.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      let dataUrl = reader.result;
      if (mimeType && typeof dataUrl === 'string' && !dataUrl.startsWith(`data:${mimeType};`)) {
        dataUrl = `data:${mimeType};base64,${dataUrl.split(',').pop()}`;
      }
      setSelectedImage({ dataUrl, mimeType, name: file.name });
      setSelectedTemplate(null);
      setIsTextEditorOpen(false);
    };
    reader.onerror = () => showToast('That image could not be opened. Try another file.', 'error');
    reader.readAsDataURL(file);
  }, [showToast]);

  const onDropRejected = useCallback((rejections) => {
    const errorsForFile = rejections[0]?.errors || [];
    const sizeError = errorsForFile.some((error) => error.code === 'file-too-large');
    const message = sizeError
      ? 'Image must be 15 MB or smaller.'
      : 'Use a JPEG, PNG, WebP, or GIF image.';
    showToast(message, 'warning');
  }, [showToast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'image/gif': ['.gif'],
    },
    maxSize: MAX_UPLOAD_SIZE,
    multiple: false,
  });

  const selectedTags = watch('tags') || [];
  const titleValue = watch('title') || '';
  const topText = textLayers.find((layer) => layer.id === 'top')?.text || '';
  const bottomText = textLayers.find((layer) => layer.id === 'bottom')?.text || '';
  const selectedSource = selectedImage?.dataUrl || selectedTemplate?.url || null;
  const isGif = selectedImage?.mimeType === 'image/gif' || selectedImage?.name?.toLowerCase().endsWith('.gif');
  const pageCount = Math.max(1, Math.ceil(templates.length / TEMPLATE_PAGE_SIZE));
  const visibleTemplates = useMemo(
    () => templates.slice(templatePage * TEMPLATE_PAGE_SIZE, (templatePage + 1) * TEMPLATE_PAGE_SIZE),
    [templates, templatePage]
  );

  const updateTextLayers = (nextOrUpdater, { recordHistory = true } = {}) => {
    const current = textLayersRef.current;
    const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(current) : nextOrUpdater;
    if (JSON.stringify(current) === JSON.stringify(next)) return;

    if (recordHistory) {
      undoStackRef.current = [...undoStackRef.current.slice(-39), current];
      redoStackRef.current = [];
    }
    textLayersRef.current = next;
    setTextLayers(next);
  };

  const updateTextLayer = (id, patch) => {
    updateTextLayers((current) => current.map((layer) => (
      layer.id === id ? { ...layer, ...patch } : layer
    )));
  };

  const addTextLayer = () => {
    if (textLayersRef.current.length >= MAX_TEXT_LAYERS) return;
    const id = `text-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const layer = {
      id,
      label: `Text ${textLayersRef.current.length + 1}`,
      text: '',
      x: 50,
      y: 50,
      font: 'impact',
      size: 7,
      color: '#ffffff',
      strokeColor: '#111111',
      outlineWidth: 14,
      align: 'center',
      rotation: 0,
    };
    updateTextLayers((current) => [...current, layer]);
    setActiveTextId(id);
  };

  const removeTextLayer = (id) => {
    if (id === 'top' || id === 'bottom') return;
    updateTextLayers((current) => current.filter((layer) => layer.id !== id));
    if (activeTextId === id) setActiveTextId('top');
  };

  const undoTextChange = () => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current = [...redoStackRef.current, textLayersRef.current];
    textLayersRef.current = previous;
    setTextLayers(previous);
    if (!previous.some((layer) => layer.id === activeTextId)) setActiveTextId('top');
  };

  const redoTextChange = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [...undoStackRef.current, textLayersRef.current];
    textLayersRef.current = next;
    setTextLayers(next);
    if (!next.some((layer) => layer.id === activeTextId)) setActiveTextId('top');
  };

  const handleTextPointerDown = (event, id) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    setActiveTextId(id);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const frame = previewFrameRef.current?.getBoundingClientRect();
    const layer = textLayersRef.current.find((item) => item.id === id);
    dragRef.current = {
      id,
      pointerId: event.pointerId,
      initialLayers: textLayersRef.current,
      offsetX: frame && layer ? event.clientX - (frame.left + frame.width * layer.x / 100) : 0,
      offsetY: frame && layer ? event.clientY - (frame.top + frame.height * layer.y / 100) : 0,
    };
  };

  const handleTextPointerMove = (event) => {
    const drag = dragRef.current;
    const frame = previewFrameRef.current?.getBoundingClientRect();
    if (!drag || drag.pointerId !== event.pointerId || !frame?.width || !frame?.height) return;

    const x = Math.min(96, Math.max(4, ((event.clientX - drag.offsetX - frame.left) / frame.width) * 100));
    const y = Math.min(96, Math.max(4, ((event.clientY - drag.offsetY - frame.top) / frame.height) * 100));
    updateTextLayers((current) => current.map((layer) => (
      layer.id === drag.id ? { ...layer, x, y } : layer
    )), { recordHistory: false });
  };

  const handleTextPointerUp = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (textLayersRef.current !== drag.initialLayers) {
      undoStackRef.current = [...undoStackRef.current.slice(-39), drag.initialLayers];
      redoStackRef.current = [];
      setHistoryVersion((version) => version + 1);
    }
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleTextKeyDown = (event, id) => {
    const movement = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!movement) return;

    event.preventDefault();
    const step = event.shiftKey ? 5 : 1;
    const layer = textLayersRef.current.find((item) => item.id === id);
    if (!layer) return;
    updateTextLayer(id, {
      x: Math.min(96, Math.max(4, layer.x + movement[0] * step)),
      y: Math.min(96, Math.max(4, layer.y + movement[1] * step)),
    });
  };

  const clearImage = () => {
    setSelectedImage(null);
    setSelectedTemplate(null);
    const initialLayers = createInitialTextLayers();
    textLayersRef.current = initialLayers;
    setTextLayers(initialLayers);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setActiveTextId('top');
    setIsTextEditorOpen(false);
  };

  const selectTemplate = (template) => {
    setSelectedTemplate(template);
    setSelectedImage(null);
    setIsTextEditorOpen(false);
  };

  const toggleTag = (tag) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter((item) => item !== tag)
      : [...selectedTags, tag];

    if (nextTags.length > 3) {
      setError('tags', { type: 'manual', message: 'Choose up to 3 tags.' });
      return;
    }

    setValue('tags', nextTags, { shouldDirty: true, shouldValidate: true });
    if (nextTags.length) clearErrors('tags');
  };

  const onSubmit = async (formData) => {
    if (!selectedSource) {
      showToast('Upload an image or choose a template first.', 'warning');
      return;
    }
    if (selectedTags.length < 1 || selectedTags.length > 3) {
      setError('tags', { type: 'manual', message: 'Choose between 1 and 3 tags.' });
      return;
    }
    if (isGif && textLayers.some((layer) => layer.text.trim())) {
      showToast('Animated GIFs publish without text. Choose a still image to add meme text.', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const sourceData = selectedImage?.dataUrl || await imageUrlToDataUrl(selectedTemplate.url);
      const imageData = await renderMemeImage(sourceData, textLayers);
      const result = await createMeme({
        title: formData.title.trim(),
        tags: selectedTags,
        imageData,
      });

      showToast('Your meme is live!', 'success');
      if (result?.meme?.id) navigate(`/meme/${result.meme.id}`);
      else navigate('/');
    } catch (error) {
      showToast(error?.response?.data?.message || error.message || 'Could not publish your meme. Try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full pb-4 text-base-content">
      <div className="grid items-stretch gap-4 lg:grid-cols-[1.02fr_0.98fr] lg:gap-5">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          aria-labelledby="image-choice-heading"
          className="flex h-full min-w-0 flex-col rounded-3xl border border-base-300/80 bg-base-100 p-3.5 shadow-sm sm:p-4"
        >
          <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600">Step 1</p>
              <h2 id="image-choice-heading" className="mt-1 text-xl font-bold">Choose your image</h2>
            </div>
            <span className="rounded-full bg-base-200 px-2.5 py-1 text-[11px] font-semibold text-base-content/60">15 MB max</span>
          </div>

          {selectedSource ? (
            <MemePreview
              source={selectedSource}
              textLayers={textLayers}
              activeTextId={activeTextId}
              isGif={isGif}
              disabled={!isTextEditorOpen || isSubmitting}
              onClear={clearImage}
              previewFrameRef={previewFrameRef}
              onTextPointerDown={handleTextPointerDown}
              onTextPointerMove={handleTextPointerMove}
              onTextPointerUp={handleTextPointerUp}
              onTextKeyDown={handleTextKeyDown}
            />
          ) : (
            <div
              {...getRootProps({
                className: `group relative flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-4 text-center transition focus-within:ring-2 focus-within:ring-primary-500 ${
                  isDragActive
                    ? 'border-primary-500 bg-primary-500/10'
                    : 'border-base-300 bg-base-200/45 hover:border-primary-500/45 hover:bg-primary-500/5'
                }`,
              })}
            >
              <input {...getInputProps({ 'aria-label': 'Upload a meme image' })} />
              <span className="mb-2 grid h-11 w-11 place-items-center rounded-2xl bg-primary-500/10 text-primary-600 transition group-hover:scale-105">
                <CloudUploadOutlinedIcon aria-hidden="true" />
              </span>
              <p className="text-sm font-bold">{isDragActive ? 'Drop it here' : 'Drop an image or browse files'}</p>
              <p className="mt-1 text-xs text-base-content/55">JPEG, PNG, WebP, or GIF · up to 15 MB</p>
            </div>
          )}

          <div className="mb-3 mt-4 flex shrink-0 items-end justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">Meme templates</h3>
              <p className="mt-0.5 text-xs text-base-content/55">100 popular templates · 6 per page</p>
            </div>
            {!templatesLoading && !templatesError && templates.length > 0 && (
              <span className="text-xs font-semibold tabular-nums text-base-content/50">Page {templatePage + 1} of {pageCount}</span>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
          {templatesLoading ? (
            <div aria-label="Loading templates" aria-busy="true" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {Array.from({ length: TEMPLATE_PAGE_SIZE }, (_, index) => (
                <div key={index} className="h-24 animate-pulse rounded-2xl bg-base-200 sm:h-28" />
              ))}
            </div>
          ) : templatesError ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-base-300 bg-base-200/50 px-4 py-6 text-center">
              <p className="text-sm font-semibold">Templates couldn’t load</p>
              <p className="mt-1 text-xs text-base-content/55">Your own image upload still works.</p>
              <button
                type="button"
                onClick={() => setTemplateRetry((attempt) => attempt + 1)}
                className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-base-300 bg-base-100 px-3 text-xs font-bold text-primary-600 hover:bg-primary-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <RefreshRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" /> Retry templates
              </button>
            </div>
          ) : templates.length === 0 ? (
            <p className="flex flex-1 items-center justify-center rounded-2xl bg-base-200/55 px-4 py-6 text-center text-sm text-base-content/60">No templates are available right now.</p>
          ) : (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={templatePage}
                  initial={{ opacity: 0, x: templatePage === 0 ? 8 : 0 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: templatePage === 0 ? -8 : 0 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                >
                  {visibleTemplates.map((template) => (
                    <TemplateTile
                      key={template.id}
                      template={template}
                      selected={selectedTemplate?.id === template.id}
                      onSelect={selectTemplate}
                    />
                  ))}
                </motion.div>
              </AnimatePresence>
              <div className="mt-auto flex shrink-0 items-center justify-between gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setTemplatePage((page) => Math.max(0, page - 1))}
                  disabled={templatePage === 0}
                  aria-label="Previous template page"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 text-xs font-bold text-base-content/70 transition hover:border-primary-500/35 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowBackIosNewRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" /> Previous
                </button>
                <span className="text-[11px] font-medium text-base-content/45">
                  {templatePage * TEMPLATE_PAGE_SIZE + 1}–{Math.min((templatePage + 1) * TEMPLATE_PAGE_SIZE, templates.length)} of {templates.length}
                </span>
                <button
                  type="button"
                  onClick={() => setTemplatePage((page) => Math.min(pageCount - 1, page + 1))}
                  disabled={templatePage >= pageCount - 1}
                  aria-label="Next template page"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 text-xs font-bold text-base-content/70 transition hover:border-primary-500/35 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ArrowForwardIosRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          aria-labelledby="meme-details-heading"
          className="flex h-full min-w-0 flex-col rounded-3xl border border-base-300/80 bg-base-100 p-3.5 shadow-sm sm:p-4"
        >
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600">Create</p>
            <h2 id="meme-details-heading" className="mt-1 text-xl font-bold">Meme details</h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-1 flex-col" aria-busy={isSubmitting}>
            <fieldset disabled={isSubmitting} className="flex-1 space-y-3.5 disabled:opacity-70">
              {selectedSource && !isGif && (
                <div>
                  <button
                    type="button"
                    aria-expanded={isTextEditorOpen}
                    onClick={() => setIsTextEditorOpen((open) => !open)}
                    disabled={isSubmitting}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-base-300 bg-base-100 px-3 text-sm font-bold text-base-content/75 transition hover:border-primary-500/45 hover:bg-primary-500/5 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <TextFieldsRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
                    {isTextEditorOpen
                      ? 'Hide text options'
                      : textLayers.some((layer) => layer.text.trim()) ? 'Edit meme text' : 'Add meme text'}
                    {!isTextEditorOpen && <span className="text-xs font-medium text-base-content/45">(Optional)</span>}
                  </button>

                  {isTextEditorOpen && (
                    <div className="mt-3 space-y-3.5">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <label htmlFor="meme-top-text" className="text-sm font-bold">Meme text</label>
                          <span className="text-[11px] text-base-content/50">80 chars each</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            id="meme-top-text"
                            value={topText}
                            onFocus={() => setActiveTextId('top')}
                            onChange={(event) => updateTextLayer('top', { text: event.target.value.slice(0, MEME_TEXT_LIMIT) })}
                            maxLength={MEME_TEXT_LIMIT}
                            disabled={isSubmitting}
                            aria-label="Top text on image"
                            placeholder="Top text"
                            className="min-h-10 w-full rounded-xl border border-base-300 bg-base-100 px-3 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
                          />
                          <input
                            aria-label="Bottom text on image"
                            value={bottomText}
                            onFocus={() => setActiveTextId('bottom')}
                            onChange={(event) => updateTextLayer('bottom', { text: event.target.value.slice(0, MEME_TEXT_LIMIT) })}
                            maxLength={MEME_TEXT_LIMIT}
                            disabled={isSubmitting}
                            placeholder="Bottom text"
                            className="min-h-10 w-full rounded-xl border border-base-300 bg-base-100 px-3 text-sm font-medium text-base-content placeholder:text-base-content/40 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
                          />
                        </div>
                      </div>

                      <TextStyleEditor
                        layers={textLayers}
                        activeLayerId={activeTextId}
                        onSelectLayer={setActiveTextId}
                        onChangeLayer={updateTextLayer}
                        onAddLayer={addTextLayer}
                        onRemoveLayer={removeTextLayer}
                        canUndo={undoStackRef.current.length > 0}
                        canRedo={redoStackRef.current.length > 0}
                        onUndo={undoTextChange}
                        onRedo={redoTextChange}
                        disabled={isSubmitting}
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="meme-title" className="text-sm font-bold">
                    Title <span className="text-[11px] font-medium text-base-content/50">(Mandatory)</span>
                  </label>
                  <span className={`text-[11px] tabular-nums ${titleValue.length > 100 ? 'text-error-500' : 'text-base-content/45'}`}>{titleValue.length}/100</span>
                </div>
                <input
                  id="meme-title"
                  maxLength={100}
                  {...register('title', {
                    required: 'Add a title before publishing.',
                    maxLength: { value: 100, message: 'Title must be 100 characters or less.' },
                    validate: (value) => value.trim().length > 0 || 'Title cannot contain only spaces.',
                  })}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'meme-title-error' : undefined}
                  placeholder="Give your meme a title"
                  className={`min-h-12 w-full rounded-xl border bg-base-100 px-3.5 text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:ring-2 focus:ring-primary-500/15 ${errors.title ? 'border-error-500 focus:border-error-500' : 'border-base-300 focus:border-primary-500'}`}
                />
                {errors.title && <p id="meme-title-error" role="alert" className="mt-1 text-xs font-medium text-error-500">{errors.title.message}</p>}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-1.5 text-sm font-bold">
                    <LocalOfferRoundedIcon sx={{ fontSize: 17 }} className="text-primary-500" aria-hidden="true" />
                    Tags <span className="text-[11px] font-medium text-base-content/50">(Mandatory)</span>
                  </label>
                  <span className="text-[11px] font-medium text-base-content/50">Choose 1–3</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {MEME_CATEGORIES.map((tag) => {
                    const active = selectedTags.includes(tag);
                    const atLimit = selectedTags.length === 3 && !active;
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                          active
                            ? 'border-primary-500 bg-primary-500 text-white shadow-sm shadow-primary-500/20'
                            : 'border-base-300 bg-base-100 text-base-content/65 hover:border-primary-500/40 hover:bg-primary-500/5 hover:text-primary-600'
                        } ${atLimit ? 'opacity-75' : ''}`}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
                {errors.tags && <p role="alert" className="mt-1.5 text-xs font-medium text-error-500">{errors.tags.message}</p>}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={isSubmitting || !selectedSource}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-extrabold text-white shadow-md shadow-primary-500/20 transition hover:-translate-y-0.5 hover:bg-primary-600 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-md"
            >
              {isSubmitting ? <LoadingSpinner size="sm" color="text-white" /> : <SendRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />}
              {isSubmitting ? 'Publishing your meme…' : 'Publish meme'}
            </button>
            <p className="mt-2 text-center text-[11px] leading-5 text-base-content/45">Your meme will appear in the community feed.</p>
          </form>
        </motion.section>
      </div>
    </div>
  );
};

export default MemeStudio;
