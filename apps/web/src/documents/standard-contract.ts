// Contrat standard fourni avec l'application : fond PDF A4 (2 pages) et emplacements prêts.
// Le texte juridique doit être relu par un juriste avant usage réel.
import type { Configuration } from "./model";

export const standardContractName = "Contrat de location SmartRentSign";
export const standardContractFile = "contrat-standard-fr.pdf";
export const standardContractConfig: Configuration = {
 "locale": "fr",
 "custom": [],
 "mappings": [
  {
   "field": "contract.number",
   "required": true,
   "page": 1,
   "x": 347,
   "y": 45,
   "width": 116,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "contract.issueDate",
   "required": false,
   "page": 1,
   "x": 481,
   "y": 45,
   "width": 71,
   "height": 19,
   "fontSize": 9,
   "rtl": false
  },
  {
   "field": "agency.name",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 123,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "agency.ice",
   "required": false,
   "page": 1,
   "x": 307,
   "y": 123,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "agency.address",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 163,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "agency.phone",
   "required": false,
   "page": 1,
   "x": 307,
   "y": 163,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "primaryDriver.fullName",
   "required": true,
   "page": 1,
   "x": 43,
   "y": 235,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "primaryDriver.identityNumber",
   "required": false,
   "page": 1,
   "x": 307,
   "y": 235,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "primaryDriver.drivingLicenseNumber",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 275,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "primaryDriver.phone",
   "required": false,
   "page": 1,
   "x": 307,
   "y": 275,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "primaryDriver.address",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 315,
   "width": 509,
   "height": 23,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "vehicle.make",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 391,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "vehicle.model",
   "required": false,
   "page": 1,
   "x": 219,
   "y": 391,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "vehicle.registrationNumber",
   "required": true,
   "page": 1,
   "x": 395,
   "y": 391,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.start",
   "required": true,
   "page": 1,
   "x": 43,
   "y": 463,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.end",
   "required": true,
   "page": 1,
   "x": 307,
   "y": 463,
   "width": 245,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.billableDays",
   "required": false,
   "page": 1,
   "x": 43,
   "y": 503,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.dailyRateMinor",
   "required": false,
   "page": 1,
   "x": 219,
   "y": 503,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.depositMinor",
   "required": false,
   "page": 1,
   "x": 395,
   "y": 503,
   "width": 157,
   "height": 19,
   "fontSize": 10,
   "rtl": false
  },
  {
   "field": "rental.totalMinor",
   "required": true,
   "page": 1,
   "x": 400,
   "y": 544,
   "width": 145,
   "height": 24,
   "fontSize": 16,
   "rtl": false
  }
 ],
 "signatures": [
  {
   "party": "agency",
   "page": 2,
   "x": 46,
   "y": 506,
   "width": 239,
   "height": 80
  },
  {
   "party": "client",
   "page": 2,
   "x": 310,
   "y": 506,
   "width": 239,
   "height": 80
  }
 ]
};
export const standardContractBase64 = "JVBERi0xLjQKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSIC9GMiAzIDAgUgo+PgplbmRvYmoKMiAwIG9iago8PAovQmFzZUZvbnQgL0hlbHZldGljYSAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAvTmFtZSAvRjEgL1N1YnR5cGUgL1R5cGUxIC9UeXBlIC9Gb250Cj4+CmVuZG9iagozIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhLUJvbGQgL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcgL05hbWUgL0YyIC9TdWJ0eXBlIC9UeXBlMSAvVHlwZSAvRm9udAo+PgplbmRvYmoKNCAwIG9iago8PAovQ29udGVudHMgOSAwIFIgL01lZGlhQm94IFsgMCAwIDU5NSA4NDIgXSAvUGFyZW50IDggMCBSIC9SZXNvdXJjZXMgPDwKL0ZvbnQgMSAwIFIgL1Byb2NTZXQgWyAvUERGIC9UZXh0IC9JbWFnZUIgL0ltYWdlQyAvSW1hZ2VJIF0KPj4gL1JvdGF0ZSAwIC9UcmFucyA8PAoKPj4gCiAgL1R5cGUgL1BhZ2UKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0NvbnRlbnRzIDEwIDAgUiAvTWVkaWFCb3ggWyAwIDAgNTk1IDg0MiBdIC9QYXJlbnQgOCAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNiAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDggMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago3IDAgb2JqCjw8Ci9BdXRob3IgKGFub255bW91cykgL0NyZWF0aW9uRGF0ZSAoRDoyMDAwMDEwMTAwMDAwMCswMCcwMCcpIC9DcmVhdG9yIChhbm9ueW1vdXMpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoRDoyMDAwMDEwMTAwMDAwMCswMCcwMCcpIC9Qcm9kdWNlciAoUmVwb3J0TGFiIFBERiBMaWJyYXJ5IC0gXChvcGVuc291cmNlXCkpIAogIC9TdWJqZWN0ICh1bnNwZWNpZmllZCkgL1RpdGxlIChDb250cmF0IGRlIGxvY2F0aW9uKSAvVHJhcHBlZCAvRmFsc2UKPj4KZW5kb2JqCjggMCBvYmoKPDwKL0NvdW50IDIgL0tpZHMgWyA0IDAgUiA1IDAgUiBdIC9UeXBlIC9QYWdlcwo+PgplbmRvYmoKOSAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAyNzMxCj4+CnN0cmVhbQpHYXRuKTswKlg5JyQmbyonYEZFVCM5cCxuTlRUKEVRdSc6TUw0YG9NWDRJMGBASC1BVUUha1hdcXRPN0svU1BEW0BOXEZCOUloL1VYZTVUcDxcci1yNV84J2lNW2RJVylXI3RuVEZLREM2Ly9QckgzakpcZSgkb0w/VT5RbyRjLCpbX3NYZTkiVStvWVxDKlpuaCVEcE9ndS9oUmtXZ0AwaD1dWUdpQm5WNWY3NHAiZFIoV3VHSjJDMDRmTjIrbCwuSmlYNlJPYm1PK3Q1JGhfaCY7WSFcaU8hXWopNjJtSTk+J00rXVZAVUd1VVhsJUFeIktWI2UqOmZYXWhkMkZqMl8uOGRNZmwpS09FLm0yamhIQyVHYWkxPyRfbjlkY2wpUV08Z210WzYzYE9BJWRpOW1UOlJCN1Zmbjk+OjpuV0pqcCpxI1JWPWZaQFdHVTFnKyFSTzUpVTNfdDMmQ0ItRCdINioiUUZDOCxRZmpiPS0/Wyo1ZmsubnVWSVAkPyZzN0hgIkIyIXBPcjNXYEgrX15kIUwhQz50JiVEJy8xPzxyNjAoKlREbmM6KWojJ2IqNGViL1NkRzBLUUtCKkYhN1ZcU0wsWE1zK2dpNiJeU1dUWDA+aDs1WFZuLD42Q2dlYS9jQGNtP0gxNj4ocXJrWF44SW9qS2gxQEQ+Tz43L0AjQWRbQU51a2EiTUNCZENobGApX0ZGODkjcXFwOHMuMGNhS0U9JlU+J0RZSm05NUpLMWUyIjdMc1lNNmZrOGAlKDdmSjUrKEtSXVVfUVBVUT0rQmhBV0UvOzVpOiQ6VlNJKCtPZCUvMGQ7dWYpZFBOTSJKNk44XVkiWDBeXW1mTGRMQ0kySklzVWBVVyNZQmk/XFUtaS8yRypbO0AnKS02RSdzL3N0Z2xwT10vVSo6MFdXaVUmUFAzVEMiKiM9S2ovT2glUDM9Ni4nXzFCVilCVTZfM2tuWWhIPi10ZlVcQiM6aDkhczJHWTJpWFNxbW1HMCdxKmI1Nj1AMCMva2FBLjkkOVk7XFgnVjg6WFxmRlAqUmJeVjwoQDQoNEBmJ15NUlteTW9GLjlNYWgyamQwKFhGRzpZPG5kVzNyNGJELkxKUm44KWpdZz5wVUNXZGA1Yj0tOVlRRjtJMzgxblUsWUlQclBkP18hTCxvZ1RWQnNEYmBnNTxQYW5sXTJiNnNEOVlsV1JuclhUWWMnMU51QVNgaCxfRVFea1lES1g0SFtITTEnLj8nIVclRmFJK28lNDZNNVZsWTUkbGRic2UiTkhZQT8jTUYiTEEqbzwpRSc1QyhjR3A0X000S24nZVUxcGZKcV8/JU1nJ19mR0pgTjJUQTs/KF9hZyxSIS4rISQnaiMkQ2BPZDsqJVF1LDFpO01Icl47Nz4lTj91a3BNUCdcXiFaNGxmV1FxPCpUOUZSKExDOEVlPjExLE5jVXNoW2hbbEBROHVbXSYuZjxsay9CWSc/czNMVjdTPzM/JTpRLDVKanJlPFFGYDVgYW1cT18tXENYbm1iZzZlWDZIdVUqX2U4PjdzZW1UZidLKl1DdCtuakNYIjAtXEtZYjRLayU2cStCa1BkS2E+OGwyLzlDYilRaEQjVSxBOkVBcmo/Mzc7TVVDWGdwY1tOVmVwb18zQVtOTmBRU0RiSEslI0pNbW5eKlheNF9pUnRbLz5TPFhEJzRpM21PNkRDYVBPS2QwN1FtS1JMKiY6MS8zSzhRQjI9MW5VW1lGPzhBXCI2Xk40IlosczVgTzQyL05mITBlKCMkPHVrXTpbQmRBWlI+KlVBN3ErcW0iK1otTHM8QV1MSWxhNTgpXjpZRiJfKUlxS29YPjprLmVLbjRKIzVLZk02LmRCZGJTaEo/JUdsKWRzST9iNDJsJ3FIb2BmaWlUWUVqO2k5IlwnNTcwYV5odEZAZm8hWThxKipHZGNcOWg/L2kmXWtmREBibmE2OTpvJlBWKXFlW05wTS9TWlJzVWlca2pQb2BDbjItTFhYPSg+PnQydE0rJlFIRDdUOjRISypoXmhJLShYamtLJmYqKUkkcHRcTFhxWCZLKT4wX1E4XjkjKyIzUSc0bChOL1kmYElyM1UyKjtzbTc+KSNfL1VSRixUYENpamBaPiRXTzEkNTo2RitgQ2tJPEFgQGxONiVTYF9vPiYzWV9jcVAlTT5HUCw7TTBLNzNpWWtRSCZcVScrW1pHTi50b2A8bzEwZ18zWSM1bUpua0ZgXHQ/P1htLTNdazQvMWFZRls2L3IzJVU2ZnNgdEE8O3JubHFWJTlqQixyRmcublZxKi1vImJlZldIVlc9LVQoJjhqJygkMGlqTysuUztoJS1yREhkQ2ZRXmUuUzxBTCxwJC1QLWwiJy01WGdPNzM0ZSZnPj44a0JJczRpQUlIXTtQV0JabUUwPD9dUW80K3BZblpeMFM9Q2tzUmIvQE9yQF1oS1ZVcnBWWEFSX2V0blpeMFM9Q2tzUmIvQE9yQF1oS1ZVcnBWWEFSPFdERENjK1RVZ0sxbTEqYEksY0AtPFBtQi1wUl80ZCoiLjgqTyVuZV5TczhUO2JJIkMiWD8iR2I4QixyZyI0Jy0pRlgpVm9yX1NaJ3JEZUVFJjY5aUBgTTxoZ0VmbDVyaXQnbztsMGJwSEJhPVM6cXNGLj9SLGxcJDBmLUQ/Xz0oLF1nMClZXjNTIlcxQl9aWHE8ImpaOkNKLDtNLUpgUyNGO0EkI1UkQmxdYytAdUphPlErJjtnVjlPc0o/Xy1LcV5APmInKWlVZygmNGE2W0c/YG0uKVRKVjEjV18sQEAyUztJXFtpZyQtQVNrTEBJLWIrZllvT1ZLS1AvQDAtcjhgYmIoY1NIVm8wJE0+QSZrSCdKJkpCOz0/Y2tJbFBRPTNXLjlIayJxSClHOGYhUVAoYWlOKS06P25IWW5cblBbTEloXltfXU9cLlc1NHFVZlJSJkYlUDwzJGtZPi4kXyMuaDpJZE8pNlBEOUc7QG5rQG1qSm5nRjksLFg0Kzc9YFszVG1iKDFiLjU5dW9cNT9OQHEvJ0glUyVmMSZRJkM/aTA9MCE7PU89Qm1Fajc8I2BmI1BgXFopOWs1cyZmO2UsLVNtZSluak0qaEQuQEdKTzZhVCM1SFY9Wm5ES1E1SkxiUUwnP0BGSylxSV40PjdpO2ZCJVUrb1UjLXJOdFBaRzRXYSNyOFlGLHMnOjlRIXUqaz5bXC4+YVsiL1w8b09QKDRnQSwkJ3JNKzhxO1RcWk5YMXN0bChPMCchQF9WYGNiQVAmTT9nRmEmK280Z14+UGRYRmxmImJkQildO2ZMO2hYOEdzQzEiaDwxaVBvZXEqXW04cHNeXClWJmtFcjtDW1lJLSoqWC5ALjtyaiNsb0QuMzdRTFBPRk9JXk5KSlFnakpHP1pyTE0mYGBPKGVrXzJhNGssMVpYUTNlWWMiRDlzal9YMiVEU0JGQF9yb1MxYkFPbEhfZj8sbDg0IU5ISGhkTkdoOD5UVERTUDFeKEppZmFEU0dTMmErMzFbQV9pVDZHaEkpTSJnJ14/cy4vKTtsXScqVGFpcUR0XDBTQltVJzpKKj4uZ3InVmE1SV4qNm83KCdvRmlxUitBRyE0ZGFmTmQub29qOUBfXH4+ZW5kc3RyZWFtCmVuZG9iagoxMCAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAxODE5Cj4+CnN0cmVhbQpHYXUwRGdNWWUpJjpOSD5Rbz9DRFg2PiJYOVVbZEQ/bUoxUklJZGg2TlJwaVE7VzIyRnJkP0xnQm04bEpSTU1vM0dVXFIzRTZjWmYxWWAlUGFKJVAsRVdVS3JMWmNEZDptQTMhTFNFKC9mXGFMMXJAVFZDVTFqa1JXa0BUbichYDsuQDpwXjxeOGRrRSlYLCFcZ2NzUCk2VWE1JCU4QWs0Il85dW09JHJDUT0iU01dJThCdGtFRV9qa1hkP1I3MVxrdTknS0k4PHI5aHM9bU1FJjZXK2kiTUNMQkJDUEZwYUlIaERSXnBBTVUtR11RcSRgQjNxZmlQaigtZ1NfOlUiVClpPWpeTyV0Z2Q9czohdDYhU2tnM1YrLzZPYnUpKSspXitwUkB0XlQzZz81SU9NK15mTCQtP2BpQytnVTgrYnJxdDJEPkhrKTJON3JuUiYrW1Q5Wi4kVyw1dCQjMlMtW15YPC89XitMRT1JOUJPRjpnLjFccUJlVk1nMkBtJElsQmQ7Xk4xcj5BdUd1LTgyYmhyXDZHJz9xYiMvQzRCSkBFcitVb2I9cz1nT3JHb3RcanVDQj5tdGQjQk9NQ3BQZ1w0YENAKTpnM1w+JXB1LFNdMFRoPCNdUFQ5bDdvKFdOW1M9WkVDOyZBKUJBU2tBYC46Tk5YLWpCYmcrNFkiTSRoRj0jZUlZLktsTVNbYUVMWGkuVVgsRlRIK0VWX0kqK29KLj8/ZF4/X3NmOytzTG5mZkwhbWE8IkEwK0o3W0NPMUlBSEYnOVBJRUFwU1pwPWczaiFCai0zbl5xanEvM0BmYEBqbmonQjZiV0Q0K2hLT2hYOWhNVD9BdVVuQzw8NSI2bm4hKT9zOk49UjUnKGNnI1goNjNZYyt1ZnVoM1tXS2pHK11CKGQjOFErQDZFY0g1Wy07KEZSOEA9RU4hWXRZZyxXLmQzMEBtLUQ+RmswTk4lUmE6Z2xXISk3REwnUS1MW1tdRUxKU3RlVC1oR25cblhIRisyKktZbCJVMWpnWVZPQjJeJm0/R3RMbnVmakYlITVFTmdBbDQ2TDJeckdYSllFN1c/KG9WYDZEbT4sXUVnUHJMJTRJdVw4OnMsJ2JVUU1RMjwiNUZNVmYhT2ZJWlBkZWxvbXVfISt1Vk5gWFo6NCJTUEBfPDYyTlxUZiYyTjMuSDFGISImYzpCRUBRdFxyPk5jI0EmPSVjMFZrWEs2OyRSYEFcUU9OVUo9XyFLU2haL1hXYilQXENjYjBdJU5xbitjXjVoJC88RnU/TVkwRVtnbClzWkwoK1hPZVA8U0pXdVJlYmJbcFs8N0Y4QGBdIVJqcTcqS1o+MnBoSi0nV10nNi90QEs3ZUdYKzFmOFQ0ZDUsM29JWFsvPFctXnNLT1RrQyRmWmcnPjtNcjVOO040M25vT3AqWkleSVFMJVUwXjlIS2AoWiY8c2A3REYuMSFFPnQvSyQnaGlHLGtfMjk8TTJbamUuYihqWmVnIyhFaEFyIT86NGNdPlhMNypnNVJfTSNYZGtzLTgmWTBHLEtKVCZxJSZBT3IkPDcpWmVDLCxKJC0+OiZYK2MnMVAwSUdibTBQUlJBXFFlU01YViNpaDM+VCNAKjBPRVInOk0ocllbcy0hXzJSbEwma2djSFpeOCUvVnU9YTM/PlIqXFonT0YjXUcwbTZIP29KISRYV1MyImRDUUckKnFIYT9bJSMtOCVpS1o5NGlTQkk8UDpHaldGL0EocU9HbWdmJVY4JilbM0FVOWEjQjQ0bkgyPm9hajkzbF9uRk5lOWYnZW5sRm0oQSo8cU1OMG1mVykjdWhsPlQzTS9WVnUxYGU4W3FbZklPbUJBQzgxIkkwMy4pT0lDYFRhalpsPVIwcjtnVjhQZidjailJWyswM29KcmIuQkFcImpudWk1ZldLVmJaV1FsQV5zJnNRUT4xLWVkbSRcWy4qJiEvbzBGLFNfO09SUF1bTWNYckljaWwhNjtLPV1sRmI1RitZPUFOZUMwYjxvM1tnc04nOEM3XC5wRyQyKCZYVyFYNm4+QE5WMXNpazc5LGw3bCFPQWxnRT1IcWlbOzgsIj9vPlIhVUBUciFRK01oLW0yRC5aIV0iPFIpTlBmYm4iVk5PQzhkRy1IVjxiYC5WX2wmI08zQVVjLEA/dVlmYzg4XzU6b14iSWw4TSxNNGlqZmJKc0QiRE8pMzlWVmNKZG8oZFJHImAxKVBtLCU7XEEwZkUwMG5TJzdQVzRqKGhuKi9FRXUyVz4wbS1oT0tBJFAubzlQZSlWZEpZZFdoQFNOU0hrVTRvSSo/cTdFSCZMNUVhSEM9JHEzWkZjbidvazNFOGoqV0dDam5jKGg7MWFHNGxMQlxmXlAyWlNOTWMnSl1eSmxnXlhBQ1FLXWMwPENeQFlmIS4hJzhIMn4+ZW5kc3RyZWFtCmVuZG9iagp4cmVmCjAgMTEKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDYxIDAwMDAwIG4gCjAwMDAwMDAxMDIgMDAwMDAgbiAKMDAwMDAwMDIwOSAwMDAwMCBuIAowMDAwMDAwMzIxIDAwMDAwIG4gCjAwMDAwMDA1MTQgMDAwMDAgbiAKMDAwMDAwMDcwOCAwMDAwMCBuIAowMDAwMDAwNzc2IDAwMDAwIG4gCjAwMDAwMDEwNDggMDAwMDAgbiAKMDAwMDAwMTExMyAwMDAwMCBuIAowMDAwMDAzOTM1IDAwMDAwIG4gCnRyYWlsZXIKPDwKL0lEIApbPDJiMmUzN2FjOWY2ZTk5Yjk4ZjIzNzEyYzQzODY5MjlkPjwyYjJlMzdhYzlmNmU5OWI5OGYyMzcxMmM0Mzg2OTI5ZD5dCiUgUmVwb3J0TGFiIGdlbmVyYXRlZCBQREYgZG9jdW1lbnQgLS0gZGlnZXN0IChvcGVuc291cmNlKQoKL0luZm8gNyAwIFIKL1Jvb3QgNiAwIFIKL1NpemUgMTEKPj4Kc3RhcnR4cmVmCjU4NDYKJSVFT0YK";
