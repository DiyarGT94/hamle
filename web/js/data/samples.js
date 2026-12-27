/* Sample games shipped with the app (the author's own games + a classic). */
export const SAMPLES = [
  {
    id: 'sample-exotic', you: 'Diyar_GT94',
    title: { tr: 'Şah avı (10 dk)', en: 'King hunt (10 min)' },
    pgn: `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.16"]
[White "Diyar_GT94"]
[Black "ExoticKhvtisss"]
[Result "0-1"]
[WhiteElo "2008"]
[BlackElo "2031"]
[TimeControl "600"]

1. e4 c5 2. Nc3 e6 3. g3 d5 4. e5 Nc6 5. f4 d4 6. Ne4 Qd5 7. Bg2 Qd8 8. c3 d3 9. b4 cxb4 10. cxb4 Nxb4 11. Ba3 Nc2+ 12. Kf2 Qd4+ 13. Kf3 Bxa3 14. Rc1 Bxc1 15. Qxc1 Bd7 16. Nd6+ Kf8 17. Kg4 h5+ 18. Kh4 g5+ 19. Kxg5 f6+ 20. Kg6 Rh6# 0-1`
  },
  {
    id: 'sample-randlor', you: 'Diyar_GT94',
    title: { tr: 'İngiliz açılışı (10 dk)', en: 'English Opening (10 min)' },
    pgn: `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.12.16"]
[White "Randlor"]
[Black "Diyar_GT94"]
[Result "1-0"]
[WhiteElo "2161"]
[BlackElo "2003"]
[TimeControl "600"]

1. c4 e5 2. Nc3 Nc6 3. Qc2 g6 4. e3 Bg7 5. a3 Nge7 6. h4 Nf5 7. h5 Nh4 8. Nd5 Rb8 9. Nxc7+ Qxc7 10. Rxh4 e4 11. Rxe4+ Be5 12. d4 Nxd4 13. exd4 d6 14. dxe5 dxe5 15. Qc3 Bf5 16. Rxe5+ Kf8 17. Rxf5 gxf5 18. Qxh8+ Ke7 19. Bg5+ Ke6 20. Qf6+ Kd7 21. O-O-O+ Ke8 22. Rd8+ Rxd8 23. Qxd8+ Qxd8 24. Bxd8 Kxd8 25. Bd3 f4 26. Bxh7 a6 27. c5 b5 28. cxb6 Kc8 29. Be4 Kb8 30. f3 a5 31. Ne2 a4 32. Nxf4 f6 33. Ne6 Kc8 34. Bc6 Kb8 35. Kd2 f5 36. Kc3 f4 37. Kb4 Kc8 38. Kxa4 Kb8 39. Kb4 Kc8 40. Kc4 Kb8 41. Kd4 Kc8 42. Ke4 Kb8 43. Kxf4 Kc8 44. h6 Kb8 45. h7 Kc8 46. h8=N Kb8 47. g4 Kc8 48. g5 Kb8 49. g6 Kc8 50. g7 Kb8 51. g8=N Kc8 52. Ke5 Kb8 53. f4 Kc8 54. f5 Kb8 55. f6 Kc8 56. f7 Kb8 57. f8=N Kc8 58. a4 Kb8 59. a5 Kc8 60. a6 Kb8 61. b4 Kc8 62. b5 Kb8 63. Kd4 Kc8 64. Kc3 Kb8 65. Kb2 Kc8 66. Ka1 Kb8 67. Kb1 Kc8 68. Kc1 Kb8 69. Kd1 Kc8 70. Ke1 Kb8 71. Kf1 Kc8 72. Kg1 Kb8 73. Kh1 Kc8 74. Kg2 Kb8 75. a7+ Kc8 76. b7# 1-0`
  },
  {
    id: 'sample-opera', you: null,
    title: { tr: 'Opera Oyunu · Morphy 1858', en: 'The Opera Game · Morphy 1858' },
    pgn: `[Event "Paris Opera"]
[Site "Paris"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl & Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`
  }
];
