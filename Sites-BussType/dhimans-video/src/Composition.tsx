import {
  AbsoluteFill,
  Composition,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

/*
  Vídeo de fundo da abertura do site do Dhiman's.
  Sem texto e sem som: o site põe o título e o véu por cima, com a cor de cada estilo.
  Seis fotos com zoom lento e fusões; a última funde-se na primeira para o vídeo repetir sem salto.
*/

const FPS = 30;
const POR_FOTO = 70; // frames que cada foto fica no ecrã (fusões incluídas)
const FUSAO = 20; // frames de cada fusão

type Foto = {
  src: string;
  // de onde para onde o zoom anda (1 = foto inteira a cobrir o ecrã)
  zoom: [number, number];
  // deslocamento em % durante a foto (x, y), para o movimento não ser sempre igual
  de: [number, number];
  para: [number, number];
  // ponto da foto que fica ao centro
  foco: string;
};

const FOTOS: Foto[] = [
  { src: "fotos/pizza-napolitana.jpg", zoom: [1.12, 1.02], de: [0, 0], para: [0, -1], foco: "50% 55%" },
  { src: "fotos/kebab-pita.jpg", zoom: [1.02, 1.12], de: [-1.5, 0], para: [1.5, 0], foco: "50% 50%" },
  { src: "fotos/pizza-fatias.jpg", zoom: [1.1, 1.0], de: [1, 1], para: [-1, -1], foco: "55% 50%" },
  { src: "fotos/falafel-prato.jpg", zoom: [1.0, 1.1], de: [0, 1.5], para: [0, -1], foco: "50% 60%" },
  { src: "fotos/pizza-frango.jpg", zoom: [1.12, 1.03], de: [-1, 0], para: [1, 0], foco: "50% 45%" },
  { src: "fotos/asas-frango.jpg", zoom: [1.02, 1.1], de: [0, -1], para: [0, 1], foco: "50% 50%" },
];

export const DURACAO = FOTOS.length * (POR_FOTO - FUSAO); // a primeira foto volta a fechar o ciclo

const Camada: React.FC<{ foto: Foto; inicio: number }> = ({ foto, inicio }) => {
  const frame = useCurrentFrame();
  const t = frame - inicio;
  if (t < 0 || t > POR_FOTO) return null;

  // Aparece ao longo da fusão; a seguinte tapa-a por cima, por isso esta não precisa de desaparecer
  const opacidade = interpolate(t, [0, FUSAO], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const p = interpolate(t, [0, POR_FOTO], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const zoom = interpolate(p, [0, 1], foto.zoom);
  const x = interpolate(p, [0, 1], [foto.de[0], foto.para[0]]);
  const y = interpolate(p, [0, 1], [foto.de[1], foto.para[1]]);

  return (
    <AbsoluteFill style={{ opacity: opacidade }}>
      <Img
        src={staticFile(foto.src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: foto.foco,
          transform: `translate(${x}%, ${y}%) scale(${zoom})`,
        }}
      />
    </AbsoluteFill>
  );
};

export const AberturaFundo: React.FC = () => {
  const passo = POR_FOTO - FUSAO;
  return (
    <AbsoluteFill style={{ backgroundColor: "#16120F" }}>
      {/* A primeira foto, já visível no frame 0 (começa a meio da sua fusão de entrada) */}
      <Camada foto={FOTOS[0]} inicio={-FUSAO} />
      {FOTOS.slice(1).map((foto, i) => (
        <Camada key={foto.src} foto={foto} inicio={(i + 1) * passo - FUSAO} />
      ))}
      {/* No fim, a primeira foto volta por cima: o último frame é igual ao primeiro */}
      <Camada foto={FOTOS[0]} inicio={FOTOS.length * passo - FUSAO} />
    </AbsoluteFill>
  );
};

export const MyComposition = () => {
  return (
    <Composition
      id="AberturaFundo"
      component={AberturaFundo}
      durationInFrames={DURACAO}
      fps={FPS}
      width={1280}
      height={720}
    />
  );
};
