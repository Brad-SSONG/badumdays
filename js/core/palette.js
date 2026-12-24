/** 고를 수 있는 색. field는 칠하는 색, on은 그 위의 글씨. 짝마다 글씨가 잘 읽히는 대비를 시험으로 확인한다. */
export const PALETTE = {
  apricot: { name: '살구', field: '#E3A893', on: '#34180F' }, brick: { name: '벽돌', field: '#A65A46', on: '#FFF3EE' }, wine: { name: '와인', field: '#6F3F4D', on: '#F9E6EA' }, mustard: { name: '겨자', field: '#DFC27A', on: '#2F2508' },
  sand: { name: '모래', field: '#D5C7B3', on: '#2E261B' }, olive: { name: '올리브', field: '#A5A56C', on: '#1E1F08' }, forest: { name: '숲', field: '#6F9079', on: '#0F2016' }, teal: { name: '청록', field: '#2F6469', on: '#E7F5F5' },
  sky: { name: '하늘', field: '#A3B9CE', on: '#132438' }, navy: { name: '남색', field: '#3D4E6E', on: '#EDF2FB' }, lilac: { name: '라일락', field: '#B9A8C9', on: '#291C36' }, ink: { name: '먹', field: '#4A4544', on: '#F7F1EE' },
};
export const keyOf = color => Object.keys(PALETTE).find(k => PALETTE[k].field === color.field);
