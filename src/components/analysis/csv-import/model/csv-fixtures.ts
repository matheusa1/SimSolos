export const SAMPLE_SEMICOLON =
  "Ponto;Argila;P;MO;pH;Al;HAl;Ca;Mg;K\n" +
  "P1;40;12,5;30;5,1;0,2;4,5;3,2;1,1;0,25\n" +
  "P2;55;3,0;20;4,6;0,8;6,0;1,5;0,6;0,10\n" +
  "P3;25;8;18;5,5;0,0;3,0;2,5;0,9;0,30";

export const SAMPLE_COMMA =
  "Ponto,Clay,P,C,pH,Al,HAl,Ca,Mg,CaMg,K\n" + "S1,40,12.5,17,5.1,0.2,4.5,3.2,1.1,4.3,0.25";

export const encodeLatin1 = (text: string): Uint8Array =>
  Uint8Array.from(Array.from(text, (char) => char.charCodeAt(0)));

export const encodeUtf8 = (text: string): Uint8Array => new TextEncoder().encode(text);
