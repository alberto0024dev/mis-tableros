import { useCallback, useState } from 'react';
import clsx from 'clsx';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type OnConnectEnd,
} from '@xyflow/react';
import { notify } from '../../components/Toast/toastStore';
import type { AppNode, Id } from '../../types';
import type { BoardData } from './useBoardData';
import { useBoardPersistence, type SaveStatus } from './useBoardPersistence';
import { nodeTypes } from './nodeTypes';
import { setBoardPointer } from './boardPointer';
import { isDuplicateConnection, nearestSide } from './connections';
import { ARROW_COLOR, EDGE_DEFAULTS } from './edgeOptions';
import { useBoardImages } from './useBoardImages';
import { useBoardPaste } from './useBoardPaste';
import { useTheme } from '../../hooks/useTheme';
import { BoardContextMenu } from './BoardContextMenu';
import { NodeContextMenu, type NodeMenuTarget } from './NodeContextMenu';
import { useNodeClipboard } from './useNodeClipboard';
import { EmptyBoardHint } from './EmptyBoardHint';
import styles from './Board.module.css';

type Props = {
  profileId: Id;
  /** Datos ya cargados del perfil. Solo se leen al montar (estado inicial). */
  initial: BoardData;
  onSaveStatusChange: (status: SaveStatus) => void;
};

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;
// Botón central del ratón (0 = izquierdo, 1 = central, 2 = derecho).
const PAN_BUTTONS = [1];
const DELETE_KEYS = ['Delete', 'Backspace'];

/**
 * Se monta con key={profileId}: al cambiar de perfil el tablero anterior se
 * desmonta entero (y guarda lo pendiente) antes de montar el nuevo.
 */
export function Board({ profileId, initial, onSaveStatusChange }: Props) {
  const [nodes, , onNodesChange] = useNodesState<AppNode>(initial.nodes);
  const [edges, , onEdgesChange] = useEdgesState<Edge>(initial.edges);

  const persistence = useBoardPersistence({
    profileId,
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onStatusChange: onSaveStatusChange,
  });

  // Copiar, pegar y duplicar elementos dentro del tablero.
  const { duplicate } = useNodeClipboard(profileId);
  useBoardPaste(profileId);

  // ---- Flechas ----
  const { addEdges, getNode, getNodes, updateNode, screenToFlowPosition, setCenter, getZoom } =
    useReactFlow<AppNode, Edge>();

  // Sin flechas de un elemento consigo mismo ni duplicadas entre los mismos puntos.
  const isValidConnection = useCallback(
    (c: Connection | Edge) => c.source !== c.target && !isDuplicateConnection(c, edges),
    [edges],
  );

  // Al soltar sobre un punto de anclaje. addEdges emite un cambio 'add', así que
  // useBoardPersistence la guarda enseguida.
  const handleConnect = useCallback(
    (c: Connection) => {
      if (!isValidConnection(c)) return;
      addEdges({ id: crypto.randomUUID(), ...c, ...EDGE_DEFAULTS });
    },
    [addEdges, isValidConnection],
  );

  // Al soltar sobre el CUERPO de un elemento (no sobre un anclaje): se conecta
  // por el lado más cercano. Soltar en un hueco vacío no crea nada.
  const handleConnectEnd = useCallback<OnConnectEnd>(
    (event, state) => {
      if (state.isValid || !state.fromNode) return; // ya la creó handleConnect
      const pointer = 'changedTouches' in event ? event.changedTouches[0] : event;
      const targetId = document
        .elementFromPoint(pointer.clientX, pointer.clientY)
        ?.closest('.react-flow__node')
        ?.getAttribute('data-id');
      if (!targetId) return;
      if (targetId === state.fromNode.id) {
        notify('Un elemento no se puede conectar consigo mismo.', 'error');
        return;
      }
      const target = getNode(targetId);
      if (!target) return;
      const width = target.measured?.width ?? target.width ?? 0;
      const height = target.measured?.height ?? target.height ?? 0;
      const point = screenToFlowPosition({ x: pointer.clientX, y: pointer.clientY });
      const connection: Connection = {
        source: state.fromNode.id,
        sourceHandle: state.fromHandle?.id ?? null,
        target: targetId,
        targetHandle: nearestSide(point, { ...target.position, width, height }),
      };
      if (isDuplicateConnection(connection, edges)) {
        notify('Ya existe una flecha entre esos dos puntos.', 'error');
        return;
      }
      handleConnect(connection);
    },
    [edges, getNode, handleConnect, screenToFlowPosition],
  );

  const addImages = useBoardImages(profileId);
  // Arrastrando archivos desde el escritorio sobre el tablero.
  const [dropping, setDropping] = useState(false);
  const { theme } = useTheme();
  // Clic derecho sobre el fondo: dónde abrir el menú (null = cerrado).
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenuAt(null), []);
  // Clic derecho sobre un elemento: menú Duplicar / Eliminar.
  const [nodeMenu, setNodeMenu] = useState<NodeMenuTarget | null>(null);
  const closeNodeMenu = useCallback(() => setNodeMenu(null), []);

  return (
    <div
      className={clsx(styles.board, dropping && styles.dropping)}
      onPointerMove={(e) => setBoardPointer({ x: e.clientX, y: e.clientY })}
      onPointerLeave={() => setBoardPointer(null)}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault(); // permite soltar
        e.dataTransfer.dropEffect = 'copy';
        setDropping(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setDropping(false);
        // En el punto donde se sueltan.
        void addImages(Array.from(e.dataTransfer.files), { x: e.clientX, y: e.clientY });
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={persistence.onNodesChange}
        onEdgesChange={persistence.onEdgesChange}
        onMoveEnd={persistence.onMoveEnd}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          setNodeMenu(null);
          setMenuAt({ x: event.clientX, y: event.clientY });
        }}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          const selected = getNodes().filter((n) => n.selected);
          let ids: string[];
          if (node.selected && selected.length > 1) {
            ids = selected.map((n) => n.id); // actúa sobre toda la selección
          } else {
            ids = [node.id]; // y si no, sobre el pulsado, que pasa a ser el único seleccionado
            selected.filter((n) => n.id !== node.id).forEach((n) => updateNode(n.id, { selected: false }));
            if (!node.selected) updateNode(node.id, { selected: true });
          }
          setMenuAt(null);
          setNodeMenu({ x: event.clientX, y: event.clientY, ids });
        }}
        // Flechas: conexión flexible (cualquier punto con cualquier otro)
        connectionMode={ConnectionMode.Loose}
        connectionRadius={30}
        defaultEdgeOptions={EDGE_DEFAULTS}
        defaultMarkerColor={ARROW_COLOR}
        isValidConnection={isValidConnection}
        onConnect={handleConnect}
        onConnectEnd={handleConnectEnd}
        nodeTypes={nodeTypes}
        forceColorMode={theme} // React Flow sigue el tema de la app
        // Controles
        zoomOnScroll
        panOnDrag={PAN_BUTTONS}
        selectionOnDrag // arrastrar con el botón izquierdo sobre el fondo = caja de selección
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        deleteKeyCode={DELETE_KEYS}
        // Vista inicial: la guardada, o encuadrar todo
        defaultViewport={initial.viewport}
        // Encuadrar todo solo si hay algo que encuadrar: en un tablero vacío, el primer
        // elemento nace donde se pide (p. ej. el clic derecho) en vez de recentrar la vista.
        fitView={!initial.viewport && initial.nodes.length > 0}
        fitViewOptions={{ maxZoom: 1, padding: 0.3 }}
        // Rendimiento: solo pinta lo visible
        onlyRenderVisibleElements
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} />
        <Controls showInteractive={false} />
        <MiniMap
          pannable // arrastrar dentro del minimapa mueve la vista (modo integrado de React Flow)
          zoomable
          className={styles.minimap}
          // Clic en el minimapa: centra la vista en ese punto, con el zoom actual.
          onClick={(_event, position) => void setCenter(position.x, position.y, { zoom: getZoom() })}
        />
      </ReactFlow>
      {nodes.length === 0 && !dropping && <EmptyBoardHint />}
      <BoardContextMenu profileId={profileId} at={menuAt} onClose={closeMenu} />
      {nodeMenu && (
        <NodeContextMenu
          target={nodeMenu}
          onDuplicate={(ids) => void duplicate(ids)}
          onClose={closeNodeMenu}
        />
      )}
    </div>
  );
}
