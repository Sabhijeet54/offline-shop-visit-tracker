import Svg, { Path, Rect, Circle } from "react-native-svg";
export default function Shop() {
  return (
    <Svg width={128} height={108} viewBox="0 0 144 118">
      <Circle cx={78} cy={62} r={53} fill="#305b50" />
      <Path
        d="M6 105H140M12 28h10m-5-5v10m104 4h12m-6-6v12"
        stroke="#a2c5a7"
        strokeWidth={2}
      />
      <Rect x={29} y={46} width={88} height={58} fill="#f9e9be" />
      <Rect x={39} y={64} width={35} height={31} fill="#76afa0" />
      <Path d="M41 84l17-18m-9 22 18-20" stroke="#b6ded0" strokeWidth={3} />
      <Rect x={84} y={64} width={24} height={40} fill="#24544b" />
      <Circle cx={90} cy={86} r={2} fill="#ffd885" />
      <Rect x={30} y={20} width={86} height={12} rx={4} fill="#f7bb66" />
      {Array.from({ length: 7 }, (_, i) => (
        <Path
          key={i}
          d={`M${31 + i * 12} 30h12L${35 + i * 15} 48v3a7.5 7.5 0 0 1-15 0v-3Z`}
          fill={i % 2 ? "#fff4d6" : "#ee895b"}
        />
      ))}
      <Path
        d="M22 93Q0 86 9 71Q24 75 22 93Q22 66 34 73Q37 86 22 93M124 94Q105 84 117 79L124 89Q127 63 138 73Q140 87 124 94"
        fill="#b8db85"
      />
      <Path d="M13 91h18l-3 14H16ZM116 92h17l-3 13h-11Z" fill="#ec9566" />
    </Svg>
  );
}
