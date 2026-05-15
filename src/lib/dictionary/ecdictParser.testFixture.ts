/**
 * ECDICT Parser Test Fixture
 * 
 * This file contains a minimal ECDICT CSV sample for testing the parser.
 * It should NOT be committed to git as it's only for development/testing.
 */

export const ECDICT_TEST_CSV = `word,phonetic,definition,translation,pos,collins,oxford,tag,bnc,frq,exchange,detail,audio
study,'stʌdi,"the act of learning about something; detailed examination","n.学习；研究；书房
v.学习；研究；细察",n.,0,0,cet4,100,500,s:studies/p:studied/d:studying,,
hello,həˈləʊ,"used as a greeting or to begin a telephone conversation","int.你好；喂
n.问候；打招呼",int.,0,0,zk,50,200,,,""
`;

export const ECDICT_CORRUPTED_CSV = `word,phonetic,definition,translation,pos,collins,oxford,tag,bnc,frq,exchange,detail,audio
#NAME?,,'test',"n.测试",n.,0,0,,,p:test,,
test,test,"a procedure intended to establish quality","n.测试；试验
v.测试；检验",n.,0,0,cet4,100,500,p:tested/d:testing,,
`;
