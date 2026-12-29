const is = process.argv[2]; require(/^(tur|ist)-/.test(is) ? './tur.cjs' : /^ses/.test(is) ? './ses.cjs' : /^canli/.test(is) ? './canli.cjs' : './gezi.cjs');
