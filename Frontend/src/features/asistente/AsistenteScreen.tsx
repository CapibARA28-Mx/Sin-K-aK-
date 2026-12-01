import type { Dispatch, SetStateAction } from 'react';
import { View } from 'react-native';
import { FeatureHeader } from '../../components/FeatureUI';
import type { ModuleId } from '../../types/module';
import { LumiChatView, type Exchange } from './LumiChatView';

export type { Exchange };

export function AsistenteScreen({
  onBack,
  onNavigate,
  exchanges,
  setExchanges
}: {
  onBack: () => void;
  onNavigate: (id: ModuleId) => void;
  exchanges: Exchange[];
  setExchanges: Dispatch<SetStateAction<Exchange[]>>;
}) {
  return (
    <View>
      <FeatureHeader
        label="Orientación rápida"
        title="Lumi"
        description="Pregunta sobre preparación y acciones útiles durante un apagón."
        onBack={onBack}
      />
      <LumiChatView
        exchanges={exchanges}
        setExchanges={setExchanges}
        onNavigate={onNavigate}
      />
    </View>
  );
}
