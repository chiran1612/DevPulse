package com.devpulse;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
public class ChatClientConfigTest {
  // The bean must return exactly what the injected builder builds (one build call).
  @Test void buildsChatClientFromBuilder() {
    var builder = mock(ChatClient.Builder.class);
    var expected = mock(ChatClient.class);
    when(builder.build()).thenReturn(expected);
    assertSame(expected, new ChatClientConfig().chatClient(builder));
    verify(builder).build();
  }
}
